/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { fas } from '@fortawesome/free-solid-svg-icons';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import translations from '../../../../assets/translations/en-US.json';
import { AuthenticationService } from 'app/core/authentication/authentication.service';
import { ConfirmationDialogComponent } from 'app/shared/confirmation-dialog/confirmation-dialog.component';
import { SynapseInboxRollbackDialogComponent } from './rollback-dialog/synapse-inbox-rollback-dialog.component';
import { SynapseInboxComponent } from './synapse-inbox.component';
import { InboxMessage } from './synapse-inbox.model';
import { deadReversal, retryingWithdrawal } from './testing/synapse-inbox.fixture';

const BASE = '/api/v1/admin/inbox';

describe('Synapse Inbox tab', () => {
  let fixture: ComponentFixture<SynapseInboxComponent>;
  let http: HttpTestingController;
  let opened: { component: unknown; data: unknown }[];
  let dialogResult: unknown;
  let notices: string[];

  async function create(permissions: string[] = ['ALL_FUNCTIONS']): Promise<void> {
    opened = [];
    notices = [];
    dialogResult = undefined;
    await TestBed.configureTestingModule({
      imports: [
        SynapseInboxComponent,
        TranslateModule.forRoot()
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: AuthenticationService, useValue: { getCredentials: () => ({ permissions }) } },
        { provide: MatSnackBar, useValue: { open: (message: string) => notices.push(message) } },
        {
          provide: MatDialog,
          useValue: {
            open: (component: unknown, config: { data: unknown }) => {
              opened.push({ component, data: config.data });
              return { afterClosed: () => of(dialogResult) };
            }
          }
        }
      ]
    }).compileComponents();
    TestBed.inject(FaIconLibrary).addIconPacks(fas);
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', translations);
    translate.use('en');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SynapseInboxComponent);
  }

  afterEach(() => http.verify());

  function flushList(dead: InboxMessage[], failed: InboxMessage[]): void {
    http.expectOne((r) => r.url === BASE && r.params.get('status') === 'DEAD').flush(dead);
    http.expectOne((r) => r.url === BASE && r.params.get('status') === 'FAILED').flush(failed);
    fixture.detectChanges();
  }

  function load(dead: InboxMessage[] = [deadReversal()], failed: InboxMessage[] = [retryingWithdrawal()]): void {
    fixture.detectChanges();
    flushList(dead, failed);
  }

  function page(): HTMLElement {
    return fixture.nativeElement;
  }

  function text(element: Element | null): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function rows(): HTMLElement[] {
    return Array.from(page().querySelectorAll<HTMLElement>('tr.mat-mdc-row'));
  }

  function rowWith(status: string): HTMLElement {
    return rows().find((row) => text(row.querySelector('.status')) === status);
  }

  it('lists each unresolved message with its account, amount and latest error', async () => {
    await create();
    load();

    expect(Array.from(rowWith('DEAD').querySelectorAll('td')).slice(0, 6).map(text)).toEqual([
      'DEAD',
      'SAVING_DEPOSIT',
      '476',
      '18.45',
      '500: Deposit failed: Response Was',
      '20 / 20'
    ]);
    expect(rows().length).toBe(2);
  });

  it('says so when nothing needs attention', async () => {
    await create();
    load([], []);

    expect(text(page().querySelector('.empty'))).toBe('No inbox messages need attention.');
    expect(rows().length).toBe(0);
  });

  it('explains a refused read instead of showing an empty list', async () => {
    await create();
    fixture.detectChanges();
    http.expectOne((r) => r.params.get('status') === 'DEAD').flush({}, { status: 403, statusText: 'Forbidden' });
    http.expectOne((r) => r.params.get('status') === 'FAILED');
    fixture.detectChanges();

    expect(text(page().querySelector('.load-error'))).toBe('You do not have permission to view the Synapse inbox.');
  });

  it('retries a message only after the operator confirms, then reloads', async () => {
    await create();
    load();
    dialogResult = { confirm: true };

    rowWith('DEAD').querySelector<HTMLButtonElement>('button.retry').click();

    expect(opened[0].component).toBe(ConfirmationDialogComponent);
    http.expectOne(`${BASE}/f5c8c332-683b-34e3-9618-1899c239ea0f/retry-now`).flush({ status: 'OK', updated: 1 });
    expect(notices).toEqual(['Queued for retry. Refresh to see the result.']);
    flushList([], []);
  });

  it('sends nothing when the operator cancels the retry', async () => {
    await create();
    load();

    rowWith('DEAD').querySelector<HTMLButtonElement>('button.retry').click();

    http.expectNone(`${BASE}/f5c8c332-683b-34e3-9618-1899c239ea0f/retry-now`);
  });

  it('offers roll back only on a dead message', async () => {
    await create();
    load();

    expect(rowWith('DEAD').querySelector('button.rollback')).not.toBeNull();
    expect(rowWith('FAILED').querySelector('button.rollback')).toBeNull();
  });

  it('rolls a dead message back with the reason the operator gave', async () => {
    await create();
    load();
    dialogResult = 'Customer refunded by cash';

    rowWith('DEAD').querySelector<HTMLButtonElement>('button.rollback').click();

    expect(opened[0].component).toBe(SynapseInboxRollbackDialogComponent);
    const req = http.expectOne(`${BASE}/f5c8c332-683b-34e3-9618-1899c239ea0f/fail-and-rollback`);
    expect(req.request.body).toEqual({ reason: 'Customer refunded by cash', confirmFineractAbsent: true });
    req.flush({ inboxId: 'x', status: 'ROLLED_BACK', reference: 'ref', summary: 'done' });
    expect(notices).toEqual(['The transaction was rolled back.']);
    flushList([], []);
  });

  it('shows why Synapse refused an action', async () => {
    await create();
    load();
    dialogResult = 'Wrong account';

    rowWith('DEAD').querySelector<HTMLButtonElement>('button.rollback').click();
    http
      .expectOne(`${BASE}/f5c8c332-683b-34e3-9618-1899c239ea0f/fail-and-rollback`)
      .flush({ defaultUserMessage: 'A reversal row cannot be voided' }, { status: 422, statusText: 'Unprocessable' });

    expect(notices).toEqual(['A reversal row cannot be voided']);
  });
});
