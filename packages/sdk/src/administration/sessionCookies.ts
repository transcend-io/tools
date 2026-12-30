/**
 * Boundary between two cookies in a combined `set-cookie` value. The comma
 * inside an `Expires` date is not followed by `name=`, so it does not match.
 */
const COMBINED_SET_COOKIE_BOUNDARY = /,(?=\s*[^;,=\s]+=)/;

/**
 * Build the `Cookie` request header value from a `set-cookie` response header.
 *
 * `set-cookie` carries attributes such as `Path` and `Expires`, and fetch joins
 * several cookies into one string. Neither is valid in a `Cookie` header, so
 * only the `name=value` pairs are kept.
 *
 * @param setCookie - Value of the `set-cookie` response header
 * @param currentCookie - `Cookie` header value to update. Cookies the response does not set are kept.
 * @returns `Cookie` header value
 */
export function buildCookieHeader(setCookie: string | null, currentCookie = ''): string {
  const pairs = [
    ...currentCookie.split(';'),
    ...(setCookie ?? '').split(COMBINED_SET_COOKIE_BOUNDARY).map((cookie) => cookie.split(';')[0]!),
  ]
    .map((pair) => pair.trim())
    .filter((pair) => pair.includes('='));

  const pairByName = new Map(pairs.map((pair) => [pair.slice(0, pair.indexOf('=')), pair]));
  return [...pairByName.values()].join('; ');
}
