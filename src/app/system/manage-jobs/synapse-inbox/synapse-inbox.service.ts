/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/** Angular Imports */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';

/** rxjs Imports */
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';

/** Custom Interceptors */
import { HANDLED_ERROR_STATUSES } from 'app/core/http/error-handler.interceptor';

/** Custom Models */
import {
  INBOX_STATUSES,
  InboxMessage,
  InboxRollbackRequest,
  InboxRollbackResult,
  InboxStatus
} from './synapse-inbox.model';

/**
 * Synapse's inbox: the messages it could not deliver to Fineract, and the operator's two ways to resolve one. URLs
 * start with `/api/v1/admin/` so the api-prefix interceptor routes them to Synapse.
 */
@Injectable({
  providedIn: 'root'
})
export class SynapseInboxService {
  private http = inject(HttpClient);

  private static readonly BASE = '/api/v1/admin/inbox';

  /** Refusals the screen explains in its own words, so the global alert would only repeat them. */
  private static readonly HANDLED = new HttpContext().set(
    HANDLED_ERROR_STATUSES,
    [
      400,
      403,
      404,
      409,
      422,
      503
    ]
  );

  /**
   * @returns {Observable<InboxMessage[]>} Every message awaiting an operator: dead first, then still retrying.
   */
  getUnresolved(): Observable<InboxMessage[]> {
    return forkJoin(INBOX_STATUSES.map((status) => this.getByStatus(status))).pipe(map((pages) => pages.flat()));
  }

  /**
   * @param {string} id Inbox message id.
   * @returns {Observable<unknown>} Queues the message for immediate redelivery to Fineract.
   */
  retry(id: string): Observable<unknown> {
    return this.http.post(`${SynapseInboxService.BASE}/${encodeURIComponent(id)}/retry-now`, null, {
      context: SynapseInboxService.HANDLED
    });
  }

  /**
   * @param {string} id Inbox message id.
   * @param {string} reason Why the transaction must not stand; kept on the audit trail.
   * @returns {Observable<InboxRollbackResult>} Undoes the transaction in every ledger that holds it.
   */
  failAndRollBack(id: string, reason: string): Observable<InboxRollbackResult> {
    const body: InboxRollbackRequest = { reason, confirmFineractAbsent: true };
    return this.http.post<InboxRollbackResult>(
      `${SynapseInboxService.BASE}/${encodeURIComponent(id)}/fail-and-rollback`,
      body,
      { context: SynapseInboxService.HANDLED }
    );
  }

  private getByStatus(status: InboxStatus): Observable<InboxMessage[]> {
    const params = new HttpParams().set('status', status).set('limit', 200);
    return this.http.get<InboxMessage[]>(SynapseInboxService.BASE, { params, context: SynapseInboxService.HANDLED });
  }
}
