import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';

import { fileExists, readJsonFile, readRepoFile } from './lib/repo-files.ts';
import { logGroup, prominentError } from './lib/reporting.ts';
import { logger } from './logger.ts';

type ChangesetConfig = {
  ignore?: unknown;
};

type PackageJsonScripts = Record<string, unknown>;

type PackageJson = {
  bin?: unknown;
  bundleDependencies?: unknown;
  bundledDependencies?: unknown;
  dependencies?: unknown;
  engines?: unknown;
  exports?: unknown;
  files?: unknown;
  main?: unknown;
  module?: unknown;
  name?: unknown;
  optionalDependencies?: unknown;
  peerDependencies?: unknown;
  peerDependenciesMeta?: unknown;
  private?: unknown;
  scripts?: PackageJsonScripts;
  sideEffects?: unknown;
  type?: unknown;
  types?: unknown;
  version?: unknown;
};

type PackageMetadata = {
  /** Workspace path from repo root (e.g. packages/cli). */
  directory: string;
  /** package.json name field. */
  name: string;
  /** When true, package is not published. */
  private: boolean;
  /** package.json version; 0.0.0 skips changeset enforcement until first release. */
  version: string | undefined;
};

const changesetConfig = readJsonFile<ChangesetConfig>('.changeset/config.json');
const ignoredPackages = new Set(
  (Array.isArray(changesetConfig.ignore) ? changesetConfig.ignore : []).filter(
    (value): value is string => typeof value === 'string',
  ),
);
const packageMetadataCache = new Map<string, PackageMetadata>();
// Only `package.json` keys that affect the published/runtime surface should require
// a changeset. Descriptive metadata and tool-only changes stay ignored.
const releaseRelevantPackageJsonKeys = [
  'bin',
  'bundleDependencies',
  'bundledDependencies',
  'dependencies',
  'engines',
  'exports',
  'files',
  'main',
  'module',
  'name',
  'optionalDependencies',
  'peerDependencies',
  'peerDependenciesMeta',
  'private',
  'sideEffects',
  'type',
  'types',
] as const;
const releaseRelevantPackageJsonScriptKeys = ['build', 'start'] as const;
/**
 * Umbrella packages that must republish when any of their `workspace:`
 * dependencies appear in a changeset. Add a directory here to opt in.
 */
const UMBRELLA_PACKAGE_DIRECTORIES = ['packages/mcp/mcp'] as const;
const WORKSPACE_DEPENDENCY_FIELDS = [
  'dependencies',
  'optionalDependencies',
  'peerDependencies',
] as const;

const baseRef = resolveChangesetBaseRef();

try {
  run();
} catch (error) {
  const details = error instanceof Error ? error.message : String(error);
  logger.error(details);
  process.exit(1);
}

function run(): void {
  const changedFiles = getChangedFiles(baseRef);
  const changedPackageFiles = changedFiles.filter((filePath) =>
    isRelevantPackageChange(filePath, baseRef),
  );
  const changedPublishablePackages = getChangedPublishablePackages(changedPackageFiles);

  if (changedPublishablePackages.length === 0) {
    return;
  }

  const changedChangesetFiles = changedFiles.filter(isChangesetFile).filter(fileExists);
  const referencedPackages = getReferencedPackages(changedChangesetFiles);
  const uncoveredPackages = changedPublishablePackages.filter(
    ({ name }) => !referencedPackages.has(name),
  );

  if (uncoveredPackages.length > 0) {
    const uncoveredPackageDirectories = new Set(
      uncoveredPackages.map(({ directory }) => directory),
    );
    const uncoveredPackageFiles = changedPackageFiles.filter((filePath) => {
      const packageDirectory = getPackageDirectory(filePath);

      return packageDirectory !== null && uncoveredPackageDirectories.has(packageDirectory);
    });
    const hasChangesetFiles = changedChangesetFiles.length > 0;

    prominentError(
      hasChangesetFiles ? 'Incomplete changeset' : 'Missing changeset',
      hasChangesetFiles
        ? 'Changeset files were found for this change, but they do not mention every changed publishable package.\nRun `pnpm changeset` or update the changeset frontmatter so each changed publishable package is listed before merging. See CONTRIBUTING.md for more information.'
        : 'No changeset was found for this change. Changes to publishable packages require a changeset.\nRun `pnpm changeset` and commit the generated file before merging. See CONTRIBUTING.md for more information.',
    );
    logGroup('Packages missing changeset coverage', uncoveredPackages.map(formatPackageInfo));
    logGroup('Changed publishable packages', changedPublishablePackages.map(formatPackageInfo));

    if (hasChangesetFiles) {
      logGroup(
        'Packages referenced by changesets',
        referencedPackages.size === 0
          ? ['- (none)']
          : Array.from(referencedPackages)
              .sort((a, b) => a.localeCompare(b))
              .map((packageName) => `- ${packageName}`),
      );
      logGroup(
        'Changed changeset files',
        changedChangesetFiles.map((filePath) => `- ${filePath}`),
      );
    }

    logGroup(
      'Changed files missing coverage',
      uncoveredPackageFiles.map((filePath) => `- ${filePath}`),
    );

    process.exit(1);
  }

  assertUmbrellaPackagesBumped(referencedPackages);
}

/**
 * Fail when a changeset bumps a workspace dependency of an umbrella package
 * without also bumping the umbrella. Consumers pin the umbrella, so a
 * sub-package-only release leaves them on stale transitive versions.
 */
function assertUmbrellaPackagesBumped(referencedPackages: Set<string>): void {
  if (referencedPackages.size === 0) {
    return;
  }

  for (const umbrellaDirectory of UMBRELLA_PACKAGE_DIRECTORIES) {
    const packageJsonPath = `${umbrellaDirectory}/package.json`;

    if (!fileExists(packageJsonPath)) {
      continue;
    }

    const umbrellaPackageJson = readJsonFile<PackageJson>(packageJsonPath);

    if (typeof umbrellaPackageJson.name !== 'string' || umbrellaPackageJson.name.length === 0) {
      throw new Error(`Missing package name in ${packageJsonPath}.`);
    }

    const workspaceDependencyNames = getWorkspaceDependencyNames(umbrellaPackageJson);
    const referencedSubPackages = Array.from(referencedPackages)
      .filter((packageName) => workspaceDependencyNames.has(packageName))
      .sort((a, b) => a.localeCompare(b));

    if (referencedSubPackages.length === 0) {
      continue;
    }

    if (referencedPackages.has(umbrellaPackageJson.name)) {
      continue;
    }

    prominentError(
      'Umbrella package not bumped',
      `A changeset lists MCP domain packages without "${umbrellaPackageJson.name}".\nAdd "${umbrellaPackageJson.name}": patch to the same changeset (or a sibling) so consumers that pin the umbrella pick up the new domain packages.`,
    );
    logGroup(
      'Workspace packages that require an umbrella bump',
      referencedSubPackages.map((packageName) => `- ${packageName}`),
    );
    logGroup('Umbrella package', [`- ${umbrellaPackageJson.name} (${umbrellaDirectory})`]);
    process.exit(1);
  }
}

/** Collect package names whose dependency range starts with `workspace:`. */
function getWorkspaceDependencyNames(packageJson: PackageJson): Set<string> {
  const workspaceDependencyNames = new Set<string>();

  for (const field of WORKSPACE_DEPENDENCY_FIELDS) {
    const dependencies = packageJson[field];

    if (!dependencies || typeof dependencies !== 'object') {
      continue;
    }

    for (const [packageName, range] of Object.entries(dependencies as Record<string, unknown>)) {
      if (typeof range === 'string' && range.startsWith('workspace:')) {
        workspaceDependencyNames.add(packageName);
      }
    }
  }

  return workspaceDependencyNames;
}

/**
 * GitHub Actions checks out `pull/N/merge` by default. That merge's first
 * parent is current `main`. Prefer it over `CHANGESET_BASE_SHA` so the
 * three-dot diff is the pull request's own changes, not every commit that
 * landed on `main` since a stale event SHA.
 */
function resolveChangesetBaseRef(): string {
  const mergeCommitFirstParent = getMergeCommitFirstParent();

  if (mergeCommitFirstParent) {
    return mergeCommitFirstParent;
  }

  return (
    process.env.CHANGESET_BASE_SHA ??
    (process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : 'origin/main')
  );
}

function getMergeCommitFirstParent(): string | null {
  try {
    const revisionList = execFileSync('git', ['rev-list', '--parents', '-n', '1', 'HEAD'], {
      encoding: 'utf8',
    })
      .trim()
      .split(/\s+/);
    const firstParent = revisionList[1];

    return revisionList.length >= 3 && firstParent ? firstParent : null;
  } catch {
    return null;
  }
}

function getChangedFiles(base: string): string[] {
  try {
    const output = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], {
      encoding: 'utf8',
    });

    return output
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);

    logger.error(`Failed to compare changes against ${base}.`);
    logger.error(details);
    process.exit(1);
  }
}

function isChangesetFile(filePath: string): boolean {
  return (
    filePath.startsWith('.changeset/') &&
    filePath.endsWith('.md') &&
    filePath !== '.changeset/README.md'
  );
}

function isRelevantPackageChange(filePath: string, base: string): boolean {
  if (!filePath.startsWith('packages/')) {
    return false;
  }

  const packageDirectory = resolvePackageDirectory(filePath);

  if (!packageDirectory) {
    return false;
  }

  const relativePath =
    filePath.length > packageDirectory.length ? filePath.slice(packageDirectory.length + 1) : '';

  if (relativePath === 'package.json') {
    return hasRelevantPackageJsonChange(filePath, base);
  }

  if (
    relativePath.startsWith('.turbo/') ||
    relativePath.startsWith('dist/') ||
    relativePath.startsWith('node_modules/') ||
    // Committed generated schemas (e.g. packages/cli/schema/). Regenerated by
    // `changeset:version:release` on major bumps; must not require a changeset
    // on the Version Packages PR after changesets have been consumed.
    relativePath.startsWith('schema/') ||
    relativePath.endsWith('.test.ts') ||
    relativePath.endsWith('.test.tsx') ||
    relativePath.endsWith('.spec.ts') ||
    relativePath.endsWith('.spec.tsx') ||
    // *.md files on package roots (e.g. README.md files)
    relativePath.split('/')[0]?.endsWith('.md')
  ) {
    return false;
  }

  return true;
}

function hasRelevantPackageJsonChange(filePath: string, base: string): boolean {
  const currentPackageJson = fileExists(filePath) ? readJsonFile<PackageJson>(filePath) : null;
  const basePackageJson = readJsonFileAtRevision<PackageJson>(base, filePath);

  if (currentPackageJson === null || basePackageJson === null) {
    return true;
  }

  return (
    serializeRelevantPackageJson(currentPackageJson) !==
    serializeRelevantPackageJson(basePackageJson)
  );
}

function readJsonFileAtRevision<T>(revision: string, filePath: string): T | null {
  if (!fileExistsAtRevision(revision, filePath)) {
    return null;
  }

  return JSON.parse(
    execFileSync('git', ['show', `${revision}:${filePath}`], {
      encoding: 'utf8',
    }),
  ) as T;
}

function fileExistsAtRevision(revision: string, filePath: string): boolean {
  try {
    execFileSync('git', ['cat-file', '-e', `${revision}:${filePath}`], {
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

function serializeRelevantPackageJson(packageJson: PackageJson): string {
  return JSON.stringify(sortJsonValue(getRelevantPackageJsonSnapshot(packageJson)));
}

function getRelevantPackageJsonSnapshot(packageJson: PackageJson): Record<string, unknown> {
  const relevantPackageJson: Record<string, unknown> = {};

  for (const key of releaseRelevantPackageJsonKeys) {
    const value = packageJson[key];

    if (value !== undefined) {
      relevantPackageJson[key] = value;
    }
  }

  const relevantScripts = getRelevantPackageJsonScripts(packageJson.scripts);

  if (Object.keys(relevantScripts).length > 0) {
    relevantPackageJson.scripts = relevantScripts;
  }

  return relevantPackageJson;
}

function getRelevantPackageJsonScripts(
  scripts: PackageJsonScripts | undefined,
): Record<string, unknown> {
  if (!scripts) {
    return {};
  }

  const relevantScripts: Record<string, unknown> = {};

  for (const key of releaseRelevantPackageJsonScriptKeys) {
    const value = scripts[key];

    if (value !== undefined) {
      relevantScripts[key] = value;
    }
  }

  return relevantScripts;
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => sortJsonValue(entry));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([key, nestedValue]) => [key, sortJsonValue(nestedValue)]),
    );
  }

  return value;
}

/**
 * Resolves the workspace package root for a path under `packages/`, including nested
 * layouts such as `packages/mcp/mcp/`.
 */
function resolvePackageDirectory(filePath: string): string | null {
  let currentDir = dirname(filePath);

  while (currentDir.startsWith('packages')) {
    if (currentDir === 'packages') {
      break;
    }

    if (fileExists(`${currentDir}/package.json`)) {
      return currentDir;
    }

    currentDir = dirname(currentDir);
  }

  return null;
}

function getPackageDirectory(filePath: string): string | null {
  return resolvePackageDirectory(filePath);
}

function getChangedPublishablePackages(filePaths: string[]): PackageMetadata[] {
  const changedPublishablePackages = new Map<string, PackageMetadata>();

  for (const filePath of filePaths) {
    const packageDirectory = getPackageDirectory(filePath);

    if (!packageDirectory) {
      continue;
    }

    const packageMetadata = getPackageMetadata(packageDirectory);

    if (
      packageMetadata.private ||
      ignoredPackages.has(packageMetadata.name) ||
      isUnreleasedPlaceholderVersion(packageMetadata.version)
    ) {
      continue;
    }

    changedPublishablePackages.set(packageMetadata.name, packageMetadata);
  }

  return Array.from(changedPublishablePackages.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

function getPackageMetadata(packageDirectory: string): PackageMetadata {
  const cachedMetadata = packageMetadataCache.get(packageDirectory);

  if (cachedMetadata) {
    return cachedMetadata;
  }

  const packageJsonPath = `${packageDirectory}/package.json`;
  const packageJson = readJsonFile<PackageJson>(packageJsonPath);

  if (typeof packageJson.name !== 'string' || packageJson.name.length === 0) {
    throw new Error(`Missing package name in ${packageJsonPath}.`);
  }

  const packageMetadata = {
    directory: packageDirectory,
    name: packageJson.name,
    private: packageJson.private === true,
    version: typeof packageJson.version === 'string' ? packageJson.version : undefined,
  };

  packageMetadataCache.set(packageDirectory, packageMetadata);

  return packageMetadata;
}

/** Packages still at the monorepo placeholder version are treated as not yet on the release train. */
function isUnreleasedPlaceholderVersion(version: string | undefined): boolean {
  return version === '0.0.0';
}

function getReferencedPackages(changesetFiles: string[]): Set<string> {
  const referencedPackages = new Set<string>();

  for (const filePath of changesetFiles) {
    for (const packageName of getReferencedPackagesFromChangeset(filePath)) {
      referencedPackages.add(packageName);
    }
  }

  return referencedPackages;
}

function getReferencedPackagesFromChangeset(filePath: string): string[] {
  const content = readRepoFile(filePath);
  const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)^---(?:\r?\n|$)/m);

  if (!frontmatterMatch) {
    throw new Error(`Could not parse changeset frontmatter in ${filePath}.`);
  }

  const frontmatter = frontmatterMatch[1]?.trim() ?? '';

  if (!frontmatter) {
    return [];
  }

  return frontmatter
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => parseChangesetFrontmatterLine(line, filePath));
}

function parseChangesetFrontmatterLine(line: string, filePath: string): string {
  const separatorIndex = line.indexOf(':');

  if (separatorIndex === -1) {
    throw new Error(`Invalid changeset frontmatter line in ${filePath}: ${line}`);
  }

  const rawPackageName = line.slice(0, separatorIndex).trim();
  const rawReleaseType = line
    .slice(separatorIndex + 1)
    .trim()
    .replace(/\s+#.*$/, '');
  const packageName = unwrapQuotes(rawPackageName);

  if (!packageName) {
    throw new Error(`Invalid package name in ${filePath}: ${line}`);
  }

  if (!isReleaseType(rawReleaseType)) {
    throw new Error(`Invalid release type in ${filePath}: ${line}`);
  }

  return packageName;
}

function unwrapQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).trim();
  }

  return value;
}

function isReleaseType(value: string): boolean {
  return value === 'major' || value === 'minor' || value === 'patch';
}

function formatPackageInfo({ name, directory }: PackageMetadata): string {
  return `- ${name} (${directory})`;
}
