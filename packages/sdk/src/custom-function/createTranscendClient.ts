import type { CustomFunction } from '@transcend-io/custom-function-types';

import { assertOk, fetchJson, graphql, type SombraFetch } from './sombraFetch.js';

const DOWNLOAD_KEYS_PAGE_SIZE = 100;

const LOGO_MAX_BYTES = 256 * 1024;

const BASE64_CHUNK_SIZE = 0x8000;

const DEFAULT_THEME: CustomFunction.PrivacyCenterTheme = {
  primary: '#1d4ed8',
  secondary: '#1f222c',
  colorMode: 'light',
};

/** The Privacy Center fields the theme is built from. */
interface PrivacyCenterThemeData {
  /** Privacy Center configuration */
  privacyCenter?: {
    /** JSON theme */
    themeStr: string;
    /** Uploaded branding */
    assets?: {
      /** Logo asset */
      logo?: {
        /** Public URL */
        src: string;
        /** Mime type */
        mimetype: string;
        /** Size in bytes */
        size: number;
      } | null;
    };
  };
}

/** Paginated `download-keys` response. */
interface DownloadKeysResponse {
  /** Files on this page, with sizes as strings or numbers */
  nodes: (Omit<CustomFunction.RequestFile, 'size'> & {
    /** Size in bytes */
    size: number | string | null;
  })[];
  /** Total number of files for the request */
  totalCount: number;
}

/**
 * Encode bytes as base64 without building one huge string argument.
 *
 * @param bytes - Bytes to encode
 * @returns Base64 text
 */
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK_SIZE));
  }
  return btoa(binary);
}

/**
 * Inline the Privacy Center logo as a data URL so a page that embeds it loads
 * nothing remotely.
 *
 * @param logo - Logo asset, if configured
 * @returns Data URL, or undefined when unavailable
 */
async function fetchLogoDataUrl(
  logo: { src: string; mimetype: string; size: number } | null | undefined,
): Promise<string | undefined> {
  if (!logo || logo.size > LOGO_MAX_BYTES) {
    return undefined;
  }
  try {
    const response = await globalThis.fetch(logo.src);
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > LOGO_MAX_BYTES) {
      return undefined;
    }
    return `data:${logo.mimetype};base64,${toBase64(bytes)}`;
  } catch (error) {
    console.warn(
      `Rendering without a logo: ${error instanceof Error ? error.message : String(error)}`,
    );
    return undefined;
  }
}

/** Arguments for {@link createTranscendClient}. */
export interface CreateTranscendClientOptions {
  /** Authenticated Sombra fetch from the Custom Function runtime. */
  fetch: SombraFetch;
  /** Transcend API key for Bearer auth. */
  apiKey: string;
}

/**
 * Build the Transcend API client used by Custom Functions.
 *
 * @param options - Fetch binding and API key
 * @returns Transcend API client
 */
export function createTranscendClient({
  fetch,
  apiKey,
}: CreateTranscendClientOptions): CustomFunction.TranscendClient {
  return {
    graphql: <T>(query: string, variables: Record<string, unknown> = {}): Promise<T> =>
      graphql<T>(fetch, apiKey, query, variables),

    async uploadProfiles({
      profiles,
      status = 'READY',
    }: {
      profiles: CustomFunction.UploadedProfile[];
      status?: 'READY';
    }): Promise<void> {
      const response = await fetch('/v1/data-silo', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ profiles, status }),
      });
      await assertOk(response, 'POST /v1/data-silo');
    },

    async markDataSiloComplete(): Promise<void> {
      const response = await fetch('/v1/data-silo', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });
      await assertOk(response, 'PUT /v1/data-silo');
    },

    async uploadDataPoint({
      dataPointName,
      body,
      contentType,
      remoteId,
      archivePath,
    }: {
      dataPointName: string;
      body: BodyInit;
      contentType: string;
      remoteId?: string;
      archivePath?: string;
    }): Promise<void> {
      const resolvedRemoteId = remoteId ?? archivePath;
      const response = await fetch('/v1/datapoint', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': contentType,
          'x-transcend-datapoint-name': dataPointName,
          ...(resolvedRemoteId ? { 'x-transcend-remote-id': resolvedRemoteId } : {}),
          ...(archivePath
            ? {
                'x-transcend-context-stringified': JSON.stringify({ archivePath }),
              }
            : {}),
        },
        body,
      });
      await assertOk(response, `POST /v1/datapoint (${dataPointName})`);
    },

    async listRequestFiles({
      requestId,
      excludeDataSiloIds = [],
    }: {
      requestId: string;
      excludeDataSiloIds?: string[];
    }): Promise<CustomFunction.RequestFile[]> {
      const files: CustomFunction.RequestFile[] = [];
      let offset = 0;
      for (;;) {
        const page = await fetchJson<DownloadKeysResponse>(
          fetch,
          apiKey,
          `/v1/data-subject-request/${requestId}/download-keys?limit=${DOWNLOAD_KEYS_PAGE_SIZE}&offset=${offset}`,
        );
        files.push(
          ...page.nodes.map((node) => ({
            ...node,
            size: node.size === null || node.size === undefined ? null : Number(node.size),
          })),
        );
        offset += page.nodes.length;
        if (page.nodes.length === 0 || offset >= page.totalCount) {
          break;
        }
      }
      return files.filter(
        (file) => !file.dataPoint || !excludeDataSiloIds.includes(file.dataPoint.dataSilo.id),
      );
    },

    async downloadRequestFile(
      file: Pick<CustomFunction.RequestFile, 'downloadKey'>,
    ): Promise<Response> {
      const downloadKey = encodeURIComponent(decodeURI(file.downloadKey));
      const response = await fetch(`/v1/files?downloadKey=${downloadKey}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return assertOk(response, 'GET /v1/files');
    },

    async getPrivacyCenterTheme(): Promise<CustomFunction.PrivacyCenterTheme> {
      try {
        const { privacyCenter } = await graphql<PrivacyCenterThemeData>(
          fetch,
          apiKey,
          `
            query PrivacyCenterTheme {
              privacyCenter {
                themeStr
                assets {
                  logo {
                    src
                    mimetype
                    size
                  }
                }
              }
            }
          `,
        );
        if (!privacyCenter) {
          throw new Error('privacyCenter not returned');
        }
        const partialTheme = JSON.parse(privacyCenter.themeStr) as {
          /** Configurable colors */
          colors?: { primary?: string; secondary?: string };
          /** Light or dark */
          colorMode?: 'light' | 'dark';
        };
        return {
          primary: partialTheme.colors?.primary || DEFAULT_THEME.primary,
          secondary: partialTheme.colors?.secondary || DEFAULT_THEME.secondary,
          colorMode: partialTheme.colorMode || DEFAULT_THEME.colorMode,
          logoDataUrl: await fetchLogoDataUrl(privacyCenter.assets?.logo),
        };
      } catch (error) {
        console.warn(
          `Using the default theme: ${error instanceof Error ? error.message : String(error)}`,
        );
        return DEFAULT_THEME;
      }
    },
  };
}
