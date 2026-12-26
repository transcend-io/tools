/** Calls a customer-ingress Sombra path with Custom Function authentication headers. */
export type SombraFetch = (path: `/${string}`, options?: RequestInit) => Promise<Response>;

/**
 * Throw a descriptive error when a response is not successful.
 *
 * @param response - Response to check
 * @param action - What the call was doing, e.g. `GET /v1/files`
 * @returns The same response when it is successful
 */
export async function assertOk(response: Response, action: string): Promise<Response> {
  if (response.ok) {
    return response;
  }
  throw new Error(
    `${action} failed: ${response.status} ${response.statusText} ${await response.text()}`,
  );
}

/**
 * Call a Transcend API path and parse the JSON response.
 *
 * @param fetch - Authenticated Sombra fetch
 * @param apiKey - Bearer token for the Transcend API
 * @param path - Transcend API path
 * @param init - Fetch options
 * @returns The parsed response body
 */
export async function fetchJson<T>(
  fetch: SombraFetch,
  apiKey: string,
  path: `/${string}`,
  init: RequestInit = {},
): Promise<T> {
  const headers = Object.fromEntries(new Headers(init.headers).entries());
  const response = await fetch(path, {
    ...init,
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${apiKey}`,
      ...headers,
    },
  });
  await assertOk(response, `${init.method ?? 'GET'} ${path}`);
  return (await response.json()) as T;
}

/**
 * Run a GraphQL query against the Transcend API.
 *
 * @param fetch - Authenticated Sombra fetch
 * @param apiKey - Bearer token for the Transcend API
 * @param query - GraphQL document
 * @param variables - Query variables
 * @returns The `data` of the response
 */
export async function graphql<T>(
  fetch: SombraFetch,
  apiKey: string,
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const { data, errors } = await fetchJson<{
    /** Query result */
    data?: T;
    /** GraphQL errors */
    errors?: { message: string }[];
  }>(fetch, apiKey, '/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (errors?.length || !data) {
    throw new Error(
      `POST /graphql failed: ${errors?.map((error) => error.message).join('; ') || 'no data returned'}`,
    );
  }
  return data;
}
