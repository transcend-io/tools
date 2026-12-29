import fs from 'node:fs';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { getGitFilesThatChanged } from '../ai/getGitFilesThatChanged.js';
import {
  commitFileOnBranch,
  createLocalUpstreamJobRepos,
  type LocalUpstreamJobRepos,
} from './gitTestRepos.js';

const HOSTILE_FILE_NAME = 'util$(touch${IFS}pwned).ts';
const UNICODE_FILE_NAME = 'café "quoted" file.ts';

describe('getGitFilesThatChanged', () => {
  let repos: LocalUpstreamJobRepos | undefined;
  const originalCwd = process.cwd();

  afterEach(() => {
    process.chdir(originalCwd);
    if (repos?.root) {
      fs.rmSync(repos.root, { force: true, recursive: true });
      repos = undefined;
    }
  });

  it('does not execute shell metacharacters in changed file names', () => {
    repos = createLocalUpstreamJobRepos();
    const { upstreamPath, jobPath } = repos;
    commitFileOnBranch(jobPath, 'pr', HOSTILE_FILE_NAME, 'x');

    const pwnedPath = path.join(jobPath, 'pwned');
    process.chdir(jobPath);

    const result = getGitFilesThatChanged({
      baseBranch: 'main',
      githubRepo: upstreamPath,
      rootDirectory: '.',
    });

    expect(fs.existsSync(pwnedPath)).toBe(false);
    expect(result.changedFiles).toContain(HOSTILE_FILE_NAME);
    expect(result.fileDiffs[HOSTILE_FILE_NAME]).toBe('x');
  });

  it('returns contents for file names with spaces, quotes, and non-ASCII letters', () => {
    repos = createLocalUpstreamJobRepos();
    const { upstreamPath, jobPath } = repos;
    commitFileOnBranch(jobPath, 'feature', UNICODE_FILE_NAME, 'unicode');

    process.chdir(jobPath);

    const result = getGitFilesThatChanged({
      baseBranch: 'main',
      githubRepo: upstreamPath,
      rootDirectory: '.',
    });

    expect(result.changedFiles).toContain(UNICODE_FILE_NAME);
    expect(result.fileDiffs[UNICODE_FILE_NAME]).toBe('unicode');
  });

  it('diffs the whole repository when rootDirectory is empty', () => {
    repos = createLocalUpstreamJobRepos();
    const { upstreamPath, jobPath } = repos;
    commitFileOnBranch(jobPath, 'pr', 'only-in-pr.ts', 'only');

    process.chdir(jobPath);

    const result = getGitFilesThatChanged({
      baseBranch: 'main',
      githubRepo: upstreamPath,
      rootDirectory: '',
    });

    expect(result.changedFiles).toContain('only-in-pr.ts');
  });

  it('rejects a baseBranch that starts with -', () => {
    repos = createLocalUpstreamJobRepos();
    const { upstreamPath, jobPath } = repos;
    process.chdir(jobPath);

    expect(() =>
      getGitFilesThatChanged({
        baseBranch: '-h',
        githubRepo: upstreamPath,
        rootDirectory: '.',
      }),
    ).toThrow(/Invalid baseBranch/);
  });
});
