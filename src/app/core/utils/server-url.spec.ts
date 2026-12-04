/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { normalizeServerUrl, normalizeServerUrls } from './server-url';

describe('normalizeServerUrl', () => {
  it('keeps protocol, host, port and path', () => {
    expect(normalizeServerUrl('https://localhost:8443')).toBe('https://localhost:8443');
    expect(normalizeServerUrl(' https://bank.example/fineract/ ')).toBe('https://bank.example/fineract');
  });

  it('drops user info, query and fragment', () => {
    expect(normalizeServerUrl('https://user:pw@bank.example/api?x=1#y')).toBe('https://bank.example/api');
  });

  it('rejects other schemes and non-URLs', () => {
    expect(normalizeServerUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeServerUrl('file:///etc/passwd')).toBeNull();
    expect(normalizeServerUrl('not a url')).toBeNull();
  });

  it('filters a list', () => {
    expect(
      normalizeServerUrls([
        'https://a.example',
        'ftp://b.example',
        'http://c.example:8080/'
      ])
    ).toEqual([
      'https://a.example',
      'http://c.example:8080'
    ]);
  });
});
