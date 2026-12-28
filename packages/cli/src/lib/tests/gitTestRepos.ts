import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function git(cwd: string, args: string[]): void {
  execFileSync('git', args, { cwd, stdio: 'pipe' });
}

export interface LocalUpstreamJobRepos {
  root: string;
  upstreamPath: string;
  jobPath: string;
}

/** Create an upstream repo and a job repo with `origin` pointing at upstream. */
export function createLocalUpstreamJobRepos(): LocalUpstreamJobRepos {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'transcend-cli-git-'));
  const upstreamPath = path.join(root, 'up');
  const jobPath = path.join(root, 'job');

  fs.mkdirSync(upstreamPath);
  fs.mkdirSync(jobPath);

  git(upstreamPath, ['init', '-b', 'main']);
  git(upstreamPath, ['config', 'user.email', 'cli-git-test@transcend.test']);
  git(upstreamPath, ['config', 'user.name', 'cli-git-test']);
  fs.writeFileSync(path.join(upstreamPath, 'a.ts'), 'a');
  git(upstreamPath, ['add', 'a.ts']);
  git(upstreamPath, ['commit', '-m', 'init']);

  git(jobPath, ['init']);
  git(jobPath, ['config', 'user.email', 'cli-git-test@transcend.test']);
  git(jobPath, ['config', 'user.name', 'cli-git-test']);
  git(jobPath, ['remote', 'add', 'origin', upstreamPath]);
  git(jobPath, ['fetch', 'origin']);
  git(jobPath, ['checkout', '-B', 'main', 'origin/main']);

  return { root, upstreamPath, jobPath };
}

export function commitFileOnBranch(
  jobPath: string,
  branch: string,
  fileName: string,
  contents: string,
): void {
  git(jobPath, ['checkout', '-B', branch]);
  fs.writeFileSync(path.join(jobPath, fileName), contents);
  git(jobPath, ['add', '--', fileName]);
  git(jobPath, ['commit', '-m', `add ${fileName}`]);
}

export function initGitRepoAt(repoPath: string, remoteOriginUrl: string): void {
  fs.mkdirSync(repoPath, { recursive: true });
  git(repoPath, ['init', '-b', 'main']);
  git(repoPath, ['config', 'user.email', 'cli-git-test@transcend.test']);
  git(repoPath, ['config', 'user.name', 'cli-git-test']);
  fs.writeFileSync(path.join(repoPath, 'README.md'), 'readme');
  git(repoPath, ['add', 'README.md']);
  git(repoPath, ['commit', '-m', 'init']);
  git(repoPath, ['remote', 'add', 'origin', remoteOriginUrl]);
}
