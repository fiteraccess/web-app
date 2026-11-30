/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
'use strict';

/**
 * Proxy configuration for running the app against a local Fineract instance.
 * Usage:
 *   ng serve --proxy-config proxy.localhost.conf.js
 */

module.exports = [
  {
    context: ['/fineract-provider'],
    // Route through Synapse (port 8444) so the SavingsProductProxyHandler enrichment (AB-265 EMT Levy
    // additionalAttributes) and other Synapse interceptors run. Synapse strips the /fineract-provider
    // context internally and forwards to Fineract on port 8448 — so we must NOT pathRewrite here.
    target: 'http://localhost:8444',
    changeOrigin: true,
    secure: false,
    logLevel: 'debug',
    on: {
      proxyReq: function (proxyReq, req, res) {
        console.log('[Proxy] Proxying:', req.method, req.url, '->', 'http://localhost:8444' + (req.url || ''));
      },
      error: function (err, req, res) {
        console.error(
          '[Proxy] Error while proxying request:',
          req && req.method,
          req && req.url,
          '-> http://localhost:8444 -',
          err && err.message
        );
        if (res && !res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'text/plain' });
          res.end('Proxy error: ' + (err && err.message ? err.message : 'Unknown error'));
        }
      }
    }
  },
  {
    context: [
      '/access',
      '/api/v1/admin'
    ],
    // Synapse's own Access API surface (/access/api/v1/*) — NIP fee policy, tier policy, channel policy,
    // statement fee schedule, etc. — and its admin API (/api/v1/admin/*, the jobs console). Distinct from
    // /fineract-provider, which is the Fineract pass-through.
    target: 'http://localhost:8444',
    changeOrigin: true,
    secure: false,
    logLevel: 'debug',
    on: {
      proxyReq: function (proxyReq, req, res) {
        console.log('[Proxy] Proxying:', req.method, req.url, '->', 'http://localhost:8444' + (req.url || ''));
      },
      error: function (err, req, res) {
        console.error(
          '[Proxy] Error while proxying request:',
          req && req.method,
          req && req.url,
          '-> http://localhost:8444 -',
          err && err.message
        );
        if (res && !res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'text/plain' });
          res.end('Proxy error: ' + (err && err.message ? err.message : 'Unknown error'));
        }
      }
    }
  }
];
