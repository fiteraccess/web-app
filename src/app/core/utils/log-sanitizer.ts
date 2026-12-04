/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Line breaks and other control characters. Kept out of log output so a value taken from a server
 * response or a user-supplied file cannot start a forged log line (CWE-117).
 */
const LOG_CONTROL_CHARACTERS = /[\u0000-\u001f\u007f\u2028\u2029]+/g;

/**
 * Converts a value to a single-line string that is safe to write to a log.
 *
 * @param {unknown} value Value to log; errors are rendered as `Name: message`.
 * @returns {string} The value as a string with control characters collapsed to a single space.
 */
export function sanitizeForLog(value: unknown): string {
  return String(value).replace(LOG_CONTROL_CHARACTERS, ' ');
}
