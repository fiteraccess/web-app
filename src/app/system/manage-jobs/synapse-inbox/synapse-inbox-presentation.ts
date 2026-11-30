/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { InboxMessage, InboxRow } from './synapse-inbox.model';

/** Synapse appends each failure to the message's error text behind this separator. */
const ATTEMPT_SEPARATOR = '-------';

const SAVINGS_ID_HEADER = 'X_FIN_SAVINGS_ID';

export function toInboxRow(message: InboxMessage): InboxRow {
  return {
    id: message.id,
    eventType: message.eventType,
    status: message.status,
    accountId: accountIdOf(message.headersJson),
    amount: amountOf(message.bodyBase64),
    error: latestError(message.errorMessage),
    createdAt: message.createdAt,
    attempts: `${message.retryCount} / ${message.maxRetries}`
  };
}

/**
 * The last attempt's error in words: Fineract's own reason when the response body Synapse appended carries one,
 * otherwise Synapse's summary with the body dropped.
 */
export function latestError(errorMessage: string | null): string {
  if (!errorMessage) return '';
  const attempts = errorMessage
    .split(ATTEMPT_SEPARATOR)
    .map((attempt) => attempt.trim())
    .filter((attempt) => attempt.length > 0);
  const latest = attempts[attempts.length - 1] ?? '';
  const bodyStart = latest.indexOf('{');
  if (bodyStart < 0) return latest.split('\n')[0].trim();
  const summary = latest.slice(0, bodyStart).replace(/[:\s]+$/, '');
  return fineractReason(latest.slice(bodyStart)) ?? summary;
}

/** Fineract puts the specific refusal in `errors[0]`, and only a generic sentence at the top level. */
function fineractReason(body: string): string | null {
  const response = parse(body);
  const errors = response?.['errors'];
  const specific = Array.isArray(errors) ? errors[0]?.defaultUserMessage : undefined;
  const reason = specific ?? response?.['defaultUserMessage'];
  return typeof reason === 'string' && reason.length > 0 ? reason : null;
}

export function accountIdOf(headersJson: string | null): string | null {
  const value = parse(headersJson)?.[SAVINGS_ID_HEADER];
  return value === undefined || value === null || value === '' ? null : String(value);
}

export function amountOf(body: string | null): number | null {
  const amount = Number(parse(body)?.['transactionAmount']);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function parse(json: string | null): Record<string, unknown> | null {
  if (!json) return null;
  try {
    const value = JSON.parse(json);
    return value !== null && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}
