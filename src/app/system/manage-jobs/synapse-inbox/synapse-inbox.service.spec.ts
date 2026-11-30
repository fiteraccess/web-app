/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { HANDLED_ERROR_STATUSES } from 'app/core/http/error-handler.interceptor';
import { SynapseInboxService } from './synapse-inbox.service';
import { InboxMessage } from './synapse-inbox.model';
import { deadReversal, retryingWithdrawal } from './testing/synapse-inbox.fixture';

const BASE = '/api/v1/admin/inbox';

describe('SynapseInboxService', () => {
  let service: SynapseInboxService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(SynapseInboxService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads the dead and the failed messages, dead first', () => {
    let actual: InboxMessage[] | undefined;
    service.getUnresolved().subscribe((messages) => (actual = messages));

    const failed = http.expectOne((r) => r.url === BASE && r.params.get('status') === 'FAILED');
    const dead = http.expectOne((r) => r.url === BASE && r.params.get('status') === 'DEAD');
    expect(dead.request.method).toBe('GET');
    expect(dead.request.params.get('limit')).toBe('200');
    failed.flush([retryingWithdrawal()]);
    dead.flush([deadReversal()]);

    expect(actual).toEqual([
      deadReversal(),
      retryingWithdrawal()
    ]);
  });

  it('retries a message by id, with nothing in the body', () => {
    service.retry('f5c8c332').subscribe();

    const req = http.expectOne(`${BASE}/f5c8c332/retry-now`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    req.flush({ status: 'OK', updated: 1 });
  });

  it('rolls a message back with the reason and the Fineract-absent attestation', () => {
    service.failAndRollBack('f5c8c332', 'Customer refunded by cash').subscribe();

    const req = http.expectOne(`${BASE}/f5c8c332/fail-and-rollback`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'Customer refunded by cash', confirmFineractAbsent: true });
    req.flush({ inboxId: 'f5c8c332', status: 'ROLLED_BACK', reference: 'ref', summary: 'done' });
  });

  it('leaves refusals to the screen, which explains them itself', () => {
    service.retry('f5c8c332').subscribe();

    const req = http.expectOne(`${BASE}/f5c8c332/retry-now`);
    expect(req.request.context.get(HANDLED_ERROR_STATUSES)).toEqual([
      400,
      403,
      404,
      409,
      422,
      503
    ]);
    req.flush({});
  });
});
