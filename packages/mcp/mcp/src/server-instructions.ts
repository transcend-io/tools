/** MCP initialize instructions for the unified @transcend-io/mcp server. */
export const UMBRELLA_DOCS_SERVER_INSTRUCTIONS =
  'For how-to, product concepts, setup guides, or "what is X" questions about Transcend ' +
  '(e.g. airgap, consent, DSR): (1) call docs_faq_search first for common customer or prospect ' +
  'questions with short factual answers, (2) call docs_list with the most distinctive terms for ' +
  'the topic (full-text over titles and article bodies) for depth, (3) call docs_fetch on the ' +
  'best matching URL, (4) answer from that content. Rows from docs_list may have an access field. A signedIn page ' +
  'returns only a preview from docs_fetch unless the caller is signed in; the preview text ' +
  'says how to sign in, so pass that on instead of guessing the article. ' +
  'API tools return data from the signed-in organization; they do not replace product ' +
  'documentation. For transcend.yml push previews, call config_diff and paste its diff ' +
  'before config_push.';

/** Instructions when docs tools are omitted via {@link TRANSCEND_MCP_SERVERS}. */
export const UMBRELLA_SERVER_INSTRUCTIONS =
  'API tools return data from the signed-in organization. For transcend.yml push previews, call ' +
  'config_diff and paste its diff before config_push.';
