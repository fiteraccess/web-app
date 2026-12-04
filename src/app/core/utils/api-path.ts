/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Encodes one value for use as a single path segment of a Fineract API URL.
 *
 * Entity and document ids reach the services from route parameters and API responses, so they are
 * treated as untrusted: percent-encoding keeps a value such as `../x` or `1?y=z` inside its own
 * segment instead of altering the request path or query. Fineract ids are numeric, which encode to
 * themselves, so well-formed ids produce exactly the URL they did before.
 *
 * @param {string | number | null | undefined} value The id or other value to place in the path.
 * @returns {string} The percent-encoded segment.
 */
export function encodePathSegment(value: string | number | null | undefined): string {
  return encodeURIComponent(String(value));
}
