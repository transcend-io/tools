import { execFileSync } from 'node:child_process';

/** Run git with an argument list (no shell). */
export function runGit(args: string[], cwd?: string): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf-8',
  });
}
