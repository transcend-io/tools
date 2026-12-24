import { afterEach, describe, expect, it, vi } from 'vitest';

import { SimpleLogger } from '../src/clients/graphql/base.js';
import { TRANSCEND_MCP_NO_BROWSER_ENV } from '../src/oauth/env.js';
import { openBrowser } from '../src/oauth/open-browser.js';

const { open } = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('open', () => ({ default: open }));

const URL_TO_OPEN = 'https://yo.com:4001/oauth/authorize?client_id=client-abc';

describe('openBrowser', () => {
  const originalNoBrowser = process.env[TRANSCEND_MCP_NO_BROWSER_ENV];

  afterEach(() => {
    vi.restoreAllMocks();
    open.mockReset();
    if (originalNoBrowser === undefined) delete process.env[TRANSCEND_MCP_NO_BROWSER_ENV];
    else process.env[TRANSCEND_MCP_NO_BROWSER_ENV] = originalNoBrowser;
  });

  it('logs the URL instead of launching a browser when TRANSCEND_MCP_NO_BROWSER=1', async () => {
    process.env[TRANSCEND_MCP_NO_BROWSER_ENV] = '1';
    const logger = new SimpleLogger();
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

    await openBrowser(URL_TO_OPEN, logger);

    expect(open).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.any(String), { url: URL_TO_OPEN });
  });

  it('launches the browser when TRANSCEND_MCP_NO_BROWSER is unset', async () => {
    delete process.env[TRANSCEND_MCP_NO_BROWSER_ENV];

    await openBrowser(URL_TO_OPEN, new SimpleLogger());

    expect(open).toHaveBeenCalledWith(URL_TO_OPEN);
  });
});
