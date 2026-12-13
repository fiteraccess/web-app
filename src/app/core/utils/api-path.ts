/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { Observable, throwError } from 'rxjs';

type DocumentEntity = 'clients' | 'client_identifiers' | 'loans' | 'savings';
type DocumentIds = [parentId: unknown] | [
      parentId: unknown,
      documentId: unknown
    ];

export function isFineractId(value: unknown): value is string | number {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0;
  }
  return typeof value === 'string' && /^0*[1-9][0-9]*$/.test(value);
}

/** Build a collection or individual document path only from positive decimal identifiers. */
export function documentPath(entity: DocumentEntity, ...ids: DocumentIds): string | null {
  if (!ids.every(isFineractId)) {
    return null;
  }
  const collection = `/${entity}/${ids[0]}/documents`;
  return ids.length === 1 ? collection : `${collection}/${ids[1]}`;
}

export function withDocumentPath<T>(
  entity: DocumentEntity,
  ids: DocumentIds,
  request: (path: string) => Observable<T>
): Observable<T> {
  const path = documentPath(entity, ...ids);
  if (!path) {
    return throwError(() => new Error(entity === 'clients' ? 'Invalid client document id.' : 'Invalid document id.'));
  }
  return request(path);
}
