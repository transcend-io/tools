import { createServer } from 'node:http';

import { describe, expect, it } from 'vitest';

/** Binds to port 0 on loopback and returns the allocated port after releasing it. */
export function getAvailablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close(() => reject(new Error('Failed to allocate a test port')));
        return;
      }
      const { port } = address;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

describe('getAvailablePort', () => {
  it('returns a free loopback port', async () => {
    const port = await getAvailablePort();
    expect(port).toBeGreaterThan(0);
  });
});
