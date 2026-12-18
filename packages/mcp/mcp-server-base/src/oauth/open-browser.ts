import open from 'open';

import { type Logger } from '../clients/graphql/base.js';
import { browserLaunchDisabled, TRANSCEND_MCP_NO_BROWSER_ENV } from './env.js';

/**
 * Opens the system default browser to the given URL (best-effort).
 */
export async function openBrowser(url: string, logger: Logger): Promise<void> {
  if (browserLaunchDisabled()) {
    logger.warn(`${TRANSCEND_MCP_NO_BROWSER_ENV}=1: open this URL manually`, { url });
    return;
  }
  try {
    await open(url);
  } catch (error) {
    logger.warn('Unable to open browser automatically. Please open this URL manually', {
      url,
      error,
    });
  }
}
