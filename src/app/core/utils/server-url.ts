/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Reduces a configured or user-entered Fineract server address to `protocol//host[:port][/path]`.
 *
 * Only `http:` and `https:` are accepted. User info, query string and fragment are dropped, and a
 * trailing slash is removed. Returns `null` for anything else, so callers can skip it.
 */
export function normalizeServerUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  const path = parsed.pathname.replace(/\/+$/, '');
  return `${parsed.protocol}//${parsed.host}${path}`;
}

/** Applies {@link normalizeServerUrl} to each entry and drops the ones it rejects. */
export function normalizeServerUrls(values: string[]): string[] {
  return values.map(normalizeServerUrl).filter((url): url is string => url !== null);
}
