/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ledgerCorrectionGuard, ledgerCorrectionsInFineract } from './ledger-corrections';

describe('ledger corrections gate', () => {
  it('keeps Fineract-side corrections hidden', () => {
    expect(ledgerCorrectionsInFineract()).toBe(false);
  });

  it('stops the edit-transaction route matching', () => {
    expect(ledgerCorrectionGuard({} as any, [])).toBe(false);
  });
});
