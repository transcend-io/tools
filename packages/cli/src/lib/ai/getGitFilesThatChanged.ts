import fastGlob from 'fast-glob';
import { difference } from 'lodash-es';

import { assertGitRefName } from '../git/assertGitRefName.js';
import { runGit } from '../git/runGit.js';

/**
 * Function thats gets the git files that have changed
 * and returns the code
 *
 * @param options - Options
 * @returns Changes files and diffs
 */
export function getGitFilesThatChanged({
  baseBranch,
  rootDirectory,
  githubRepo,
  excludedGlob = [],
  fileBlockList = [],
}: {
  /** Base branch */
  baseBranch: string;
  /** Github repo name */
  githubRepo: string;
  /** Root directory */
  rootDirectory: string;
  /** A glob that excludes files */
  excludedGlob?: string[];
  /** Block list of files to not process */
  fileBlockList?: string[];
}): {
  /** The list of files that changed */
  changedFiles: string[];
  /** Github repo name */
  repoName: string;
  /** Current commit */
  commit: string;
  /** File diffs */
  fileDiffs: { [k in string]: string };
} {
  assertGitRefName(baseBranch, 'baseBranch');

  runGit(['fetch', '--', 'origin', baseBranch]);

  const lsRemoteOut = runGit(['ls-remote', '--', githubRepo, `refs/heads/${baseBranch}`]);
  const latestBasedCommit = lsRemoteOut
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split('\t')[0]!)[0];

  const latestThisCommit = runGit(['rev-parse', 'HEAD']).trim().split('\n')[0];

  if (!latestBasedCommit || !latestThisCommit) {
    throw new Error('FAILED TO FIND COMMIT RANGE');
  }

  runGit(['fetch', '--', 'origin']);

  const diffRange = `${baseBranch || latestBasedCommit}...${latestThisCommit}`;
  const diffArgs = ['diff', '-z', '--name-only', diffRange];
  if (rootDirectory) {
    diffArgs.push('--', rootDirectory);
  }
  const diff = runGit(diffArgs);

  const changedFiles = difference(
    diff.split('\0').filter((f) => f),
    fileBlockList,
  );

  const filteredChanges =
    excludedGlob.length > 0 ? fastGlob.sync(changedFiles, { ignore: excludedGlob }) : changedFiles;

  const fileDiffs: { [k in string]: string } = {};
  filteredChanges.forEach((file) => {
    fileDiffs[file] = runGit(['show', `${latestThisCommit}:${file}`]);
  });

  const repoName = githubRepo.split('/').pop()!.split('.')[0];

  return {
    changedFiles,
    fileDiffs,
    repoName,
    commit: latestThisCommit,
  };
}
