/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { accountIdOf, amountOf, latestError, toInboxRow } from './synapse-inbox-presentation';
import { canRollBackInboxMessage } from './synapse-inbox-permissions';
import { deadReversal } from './testing/synapse-inbox.fixture';

describe('Synapse inbox presentation', () => {
  it('shapes a message into the row an operator reads', () => {
    expect(toInboxRow(deadReversal())).toEqual({
      id: 'f5c8c332-683b-34e3-9618-1899c239ea0f',
      eventType: 'SAVING_DEPOSIT',
      status: 'DEAD',
      accountId: '476',
      amount: 18.45,
      error: '500: Deposit failed: Response Was',
      createdAt: '2026-08-27T15:24:16.794675',
      attempts: '20 / 20'
    });
  });

  describe('latestError', () => {
    it('keeps only the last attempt, without the response body that follows its first line', () => {
      expect(latestError('403: first\n-------\n500: second\n{"status":500}')).toBe('500: second');
    });

    it("shows Fineract's specific reason when the appended response body carries one", () => {
      const body =
        '{"defaultUserMessage":"Errors contain reason for domain rule violation.",' +
        '"errors":[{"defaultUserMessage":"Savings account credit transactions are blocked"}]}';

      expect(latestError(`Deposit failed: Response Was: ${body}`)).toBe(
        'Savings account credit transactions are blocked'
      );
    });

    it("falls back to Fineract's general message, then to Synapse's summary when the body is cut short", () => {
      expect(latestError('Withdrawal failed: {"defaultUserMessage":"Insufficient account balance"}')).toBe(
        'Insufficient account balance'
      );
      expect(latestError('Deposit failed: Response Was: {"developerMessage":"Request was unders')).toBe(
        'Deposit failed: Response Was'
      );
    });

    it('ignores a trailing separator', () => {
      expect(latestError('-------\n500: only\n-------\n')).toBe('500: only');
    });

    it('is empty when Synapse recorded no error', () => {
      expect(latestError(null)).toBe('');
    });
  });

  describe('accountIdOf', () => {
    it('reads the savings account from the message headers', () => {
      expect(accountIdOf('{"X_FIN_SAVINGS_ID":"476"}')).toBe('476');
    });

    it('is null when the headers name no account or are not JSON', () => {
      expect(accountIdOf('{"X-FINPROXY-REQ-TYPE":"SAVING_DEPOSIT"}')).toBeNull();
      expect(accountIdOf('not json')).toBeNull();
      expect(accountIdOf(null)).toBeNull();
    });
  });

  describe('amountOf', () => {
    it('reads the transaction amount from the message body', () => {
      expect(amountOf('{"transactionAmount":10}')).toBe(10);
      expect(amountOf('{"transactionAmount":"18.45"}')).toBe(18.45);
    });

    it('is null when the body carries no amount', () => {
      expect(amountOf('{"isBulk":true}')).toBeNull();
      expect(amountOf('')).toBeNull();
    });
  });

  describe('canRollBackInboxMessage', () => {
    it('needs the rollback permission when RBAC is on', () => {
      expect(canRollBackInboxMessage(['ROLLBACK_INBOXMESSAGE'], true)).toBe(true);
      expect(canRollBackInboxMessage(['READ_SYNAPSEJOB'], true)).toBe(false);
    });
  });
});
