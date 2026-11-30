/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { CanMatchFn } from '@angular/router';

/**
 * Access: Synapse posts savings money to its own ledger and refuses Fineract-side corrections of it
 * (undo, reverse or edit of a savings transaction, account transfer undo) with 422. Corrections go
 * through the Synapse reversal API, so these actions are hidden. The code is kept so future upstream
 * syncs stay cheap.
 */
export function ledgerCorrectionsInFineract(): boolean {
  return false;
}

/** Route guard: the route only matches when Fineract-side ledger corrections are allowed. */
export const ledgerCorrectionGuard: CanMatchFn = () => ledgerCorrectionsInFineract();
