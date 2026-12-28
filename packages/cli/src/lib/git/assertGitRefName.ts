/** Reject ref names that git could treat as a CLI option. */
export function assertGitRefName(ref: string, label: string): void {
  if (!ref || ref.startsWith('-')) {
    throw new Error(`Invalid ${label}`);
  }
}
