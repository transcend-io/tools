import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { parseGitRepositoryNameFromRemoteUrl } from '../git/parseGitRepositoryNameFromRemoteUrl.js';
import { readGitOriginRemoteUrl } from '../git/readGitOriginRemoteUrl.js';
import { initGitRepoAt } from './gitTestRepos.js';

describe('readGitOriginRemoteUrl', () => {
  let root: string | undefined;

  afterEach(() => {
    if (root) {
      fs.rmSync(root, { force: true, recursive: true });
      root = undefined;
    }
  });

  it('does not run shell commands in scanPath (inventory scan-packages)', () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'transcend-cli-scan-path-'));
    const repoPath = path.join(root, 'foo; touch pwned');
    const pwnedMarker = path.join(root, 'pwned');

    initGitRepoAt(repoPath, 'https://github.com/acme/widget-service.git');

    expect(fs.existsSync(pwnedMarker)).toBe(false);
    const url = readGitOriginRemoteUrl(repoPath);
    expect(fs.existsSync(pwnedMarker)).toBe(false);
    expect(parseGitRepositoryNameFromRemoteUrl(url)).toBe('acme/widget-service');
  });
});
