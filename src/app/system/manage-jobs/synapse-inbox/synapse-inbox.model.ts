/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/** One message as Synapse's inbox admin API (`/api/v1/admin/inbox`) returns it. */
export interface InboxMessage {
  id: string;
  eventType: string;
  status: InboxStatus;
  errorMessage: string | null;
  createdAt: string | null;
  processedAt: string | null;
  retryCount: number;
  maxRetries: number;
  nextRetryAt: string | null;
  headersJson: string | null;
  /** The message body as text, despite the name. */
  bodyBase64: string | null;
}

/** The statuses an operator has to act on: still retrying, or given up. */
export type InboxStatus = 'FAILED' | 'DEAD';

export const INBOX_STATUSES: readonly InboxStatus[] = [
  'DEAD',
  'FAILED'
];

/** What the table shows for one message. */
export interface InboxRow {
  id: string;
  eventType: string;
  status: InboxStatus;
  accountId: string | null;
  amount: number | null;
  error: string;
  createdAt: string | null;
  attempts: string;
}

export interface InboxRollbackRequest {
  reason: string;
  /** The operator's attestation that Fineract holds no posting for the message. */
  confirmFineractAbsent: true;
}

export interface InboxRollbackResult {
  inboxId: string;
  status: string;
  reference: string;
  summary: string;
}
