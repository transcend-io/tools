import type { Got } from 'got';

import type {
  GetPolicyBundleVersionResponse,
  PolicyBundleVersion,
  PolicyBundleVersionListResponse,
} from '../types.js';
import { throwPolicyEngineRequestError } from './formatPolicyEngineRequestError.js';

/** Options for resolving a policy bundle version. */
export interface ResolvePolicyBundleVersionOptions {
  /** Caller-supplied version label; omitted to pick the latest by createdAt */
  version?: string;
  /** Version UUID */
  versionId?: string;
}

/**
 * Maps a nested get-version API response to the canonical version record shape.
 *
 * @param body - Version metadata from `GET /policy-bundles/:id/versions/:versionId`
 * @returns Version record used by CLI commands
 */
function mapGetPolicyBundleVersionResponse(
  body: GetPolicyBundleVersionResponse,
): PolicyBundleVersion {
  return {
    id: body.versionId,
    version: body.version,
    versionNumber: body.versionNumber,
    sha256: body.sha256,
    sizeBytes: body.sizeBytes,
    description: body.description,
    createdBy: '',
    activatedAt: body.activatedAt,
    deactivatedAt: body.deactivatedAt,
    createdAt: body.uploadedAt,
    updatedAt: body.uploadedAt,
  };
}

/**
 * Fetches a version scoped to a parent bundle via list filters or direct id lookup.
 *
 * @param client - Policy Engine REST client
 * @param bundleId - Parent bundle UUID
 * @param searchParams - List endpoint query parameters
 * @returns First matching version on the page
 */
async function fetchPolicyBundleVersionPage(
  client: Pick<Got, 'get'>,
  bundleId: string,
  searchParams: Record<string, string | number>,
): Promise<PolicyBundleVersion | undefined> {
  try {
    const body = await client
      .get(`v1/policy-engine/policy-bundles/${bundleId}/versions`, {
        searchParams,
      })
      .json<PolicyBundleVersionListResponse>();
    return body.nodes[0];
  } catch (error) {
    throwPolicyEngineRequestError(error);
  }
}

/**
 * Resolves a version by UUID under the given parent bundle.
 *
 * Uses the nested control-plane route (same path as `transcend policy download`).
 *
 * @param client - Policy Engine REST client
 * @param bundleId - Parent bundle UUID
 * @param versionId - Version UUID
 * @returns Matching version record
 */
async function resolvePolicyBundleVersionById(
  client: Pick<Got, 'get'>,
  bundleId: string,
  versionId: string,
): Promise<PolicyBundleVersion> {
  let body: GetPolicyBundleVersionResponse;
  try {
    body = await client
      .get(`v1/policy-engine/policy-bundles/${bundleId}/versions/${versionId}`)
      .json<GetPolicyBundleVersionResponse>();
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'response' in error &&
      (error as { response?: { statusCode?: number } }).response?.statusCode === 404
    ) {
      throw new Error(`Version id "${versionId}" was not found for this policy bundle.`);
    }
    throwPolicyEngineRequestError(error);
  }

  return mapGetPolicyBundleVersionResponse(body);
}

/**
 * Resolves a version label or UUID to a version record, or picks the latest by createdAt.
 *
 * @param client - Policy Engine REST client
 * @param bundleId - Parent bundle UUID
 * @param options - Version lookup options
 * @returns Matching or latest version record
 */
export async function resolvePolicyBundleVersion(
  client: Pick<Got, 'get'>,
  bundleId: string,
  options: ResolvePolicyBundleVersionOptions,
): Promise<PolicyBundleVersion> {
  if (options.versionId) {
    return resolvePolicyBundleVersionById(client, bundleId, options.versionId);
  }

  const searchParams: Record<string, string | number> = { limit: 1 };
  if (options.version) {
    // A `vN` lookup means the server-assigned number, which also resolves
    // versions uploaded with a custom (e.g. timestamp) label.
    const versionNumberMatch = /^v(\d+)$/.exec(options.version);
    if (versionNumberMatch) {
      searchParams['filter[versionNumber]'] = Number.parseInt(versionNumberMatch[1], 10);
    } else {
      searchParams['filter[version]'] = options.version;
    }
  }

  const match = await fetchPolicyBundleVersionPage(client, bundleId, searchParams);

  if (!match) {
    if (options.version) {
      throw new Error(`Version "${options.version}" was not found for this policy bundle.`);
    }
    throw new Error('No versions found for this policy bundle.');
  }

  return match;
}
