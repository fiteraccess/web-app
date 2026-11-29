/**
 * Copyright since 2026 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Reasons an upstream spec is skipped in this fork.
 *
 * Each one names a screen the fork deliberately keeps in its own form, so the upstream spec drives markup or
 * behaviour that is not here. The specs stay in the tree, so an upstream sync merges cleanly. Search for
 * `FORK_DIVERGENCE` to list them, and when the fork adopts the upstream screen, delete the skip and the reason.
 */
export const FORK_DIVERGENCE = {
  /** The 1.16.1 sync reverted WEB-1116 (Clients, Groups and Centers enhancements): the fork keeps its own group and client-list screens. */
  web1116Reverted: 'Fork keeps its own client-list and group screens (upstream WEB-1116 reverted in the 1.16.1 sync).',
  /** The 1.16.1 sync reverted WEB-977 (client list and general tab redesign). */
  web977Reverted: 'Fork keeps its own client general tab (upstream WEB-977 reverted in the 1.16.1 sync).',
  /** The fork's client form makes gender and date of birth mandatory for a person, so Preview stays hidden until both are set. */
  clientFormMandatoryFields:
    'Fork client form requires gender and date of birth for a person, so the Preview step stays hidden in these flows.',
  /** The fork keeps its own reports catalogue instead of the upstream engine-chip catalogue. */
  reportsCatalogue: 'Fork keeps its own reports catalogue (no upstream `a.row` catalogue rows).',
  /** Base Teller sits behind the fork's plugin-features flag. */
  baseTellerBehindPluginFlag: 'Fork shows Base Teller only when plugin features are enabled.'
} as const;
