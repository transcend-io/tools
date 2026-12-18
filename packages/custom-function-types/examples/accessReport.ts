import type { CustomFunction } from '@transcend-io/custom-function-types';

/**
 * Escape a value for HTML text or attributes.
 *
 * @param value - Raw value
 * @returns Escaped string
 */
function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Build a one-page HTML summary of an access request from the archive files.
 *
 * Requires Sombra 7.664.0 or later.
 *
 * @param argument - Services and payload provided for the datapoint invocation
 */
export default async function customFunction({
  environment,
  payload,
  sdk,
}: CustomFunction.Argument): Promise<void> {
  const apiKey = environment.TRANSCEND_API_KEY;
  if (!apiKey) {
    throw new Error('TRANSCEND_API_KEY is required');
  }
  const transcend = sdk.transcend({ apiKey });
  const files = await transcend.listRequestFiles({
    requestId: payload.extras.request.id,
    excludeDataSiloIds: [payload.extras.dataSilo.id],
  });
  const theme = await transcend.getPrivacyCenterTheme();

  const rows = files
    .map(
      (file) =>
        `<tr><td>${escapeHtml(file.fileName)}</td><td>${escapeHtml(String(file.size ?? ''))}</td></tr>`,
    )
    .join('');

  await transcend.uploadDataPoint({
    dataPointName: 'report',
    archivePath: 'index.html',
    contentType: 'text/html',
    body: `<body style="border-top: 4px solid ${escapeHtml(theme.primary)}"><table>${rows}</table></body>`,
  });
  await transcend.markDataSiloComplete();
}
