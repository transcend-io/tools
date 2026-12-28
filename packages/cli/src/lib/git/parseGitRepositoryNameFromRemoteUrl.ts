/** Parse a repository slug from `git remote` HTTPS or SSH URLs. */
export function parseGitRepositoryNameFromRemoteUrl(url: string): string | undefined {
  const trimmed = url.trim();
  if (!trimmed) {
    return undefined;
  }

  const [gitRepositoryName] = !trimmed.includes('https:')
    ? (trimmed.split(':').pop() || '').split('.')
    : trimmed.split('/').slice(3).join('/').split('.');

  return gitRepositoryName || undefined;
}
