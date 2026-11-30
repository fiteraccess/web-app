/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { hasAllPermissions } from 'app/accounting/nip-switches/nip-switch-permissions';
import { environment } from '../../../../environments/environment';

/** The permission Synapse requires on `fail-and-rollback`. */
export const INBOX_ROLLBACK_PERMISSION = 'ROLLBACK_INBOXMESSAGE';

export function canRollBackInboxMessage(
  permissions: readonly string[],
  rbacEnabled: boolean = environment.productionModeEnableRBAC
): boolean {
  return hasAllPermissions([INBOX_ROLLBACK_PERMISSION], permissions, rbacEnabled);
}
