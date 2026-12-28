import { runGit } from './runGit.js';

/** Read `remote.origin.url` for a repository path (no shell). */
export function readGitOriginRemoteUrl(repoPath: string): string {
  return runGit(['-C', repoPath, 'config', '--get', 'remote.origin.url']).trim();
}
