/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { CanMatchFn } from '@angular/router';
import { environment } from '../../../environments/environment';

/**
 * Access: screens that call Mifos plugin endpoints Apache Fineract 1.16.1 does not serve
 * (Base Teller `/v2/base-teller/*`, foreign currency and exchange rates, transfer fees,
 * self-service users, the runtime theme editor, the enrollment status board).
 *
 * The code is kept so future upstream syncs stay cheap, but the routes do not match and the
 * menu entries are hidden unless `enablePluginFeatures` is switched on for a deployment that
 * has the plugins.
 */
export function pluginFeaturesEnabled(): boolean {
  return environment.enablePluginFeatures === true;
}

/** Route guard: the route only matches when plugin features are enabled. */
export const pluginFeatureGuard: CanMatchFn = () => pluginFeaturesEnabled();
