/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { InboxMessage } from '../synapse-inbox.model';

/** A deposit Fineract refused on every attempt, so Synapse gave up on it. */
export function deadReversal(): InboxMessage {
  return {
    id: 'f5c8c332-683b-34e3-9618-1899c239ea0f',
    eventType: 'SAVING_DEPOSIT',
    status: 'DEAD',
    errorMessage: '500: Deposit failed: Response Was\n-------\n500: Deposit failed: Response Was\n{"status":500}',
    createdAt: '2026-08-27T15:24:16.794675',
    processedAt: '2026-10-14T11:08:47.855632',
    retryCount: 20,
    maxRetries: 20,
    nextRetryAt: null,
    headersJson: '{"X_FIN_SAVINGS_ID":"476","X-FINPROXY-REQ-TYPE":"SAVING_DEPOSIT"}',
    bodyBase64: '{"transactionAmount":18.45}'
  };
}

/** A withdrawal still inside its retries. */
export function retryingWithdrawal(): InboxMessage {
  return {
    id: '36bb3692-625a-34b7-9ff3-737e3ccea418',
    eventType: 'SAVING_WITHDRAWAL',
    status: 'FAILED',
    errorMessage: '403: Withdrawal failed',
    createdAt: '2026-11-24T09:38:42.428',
    processedAt: '2026-11-24T09:38:43.100',
    retryCount: 3,
    maxRetries: 20,
    nextRetryAt: '2026-11-24T09:40:00',
    headersJson: '{"X_FIN_SAVINGS_ID":"476"}',
    bodyBase64: '{"transactionAmount":10}'
  };
}
