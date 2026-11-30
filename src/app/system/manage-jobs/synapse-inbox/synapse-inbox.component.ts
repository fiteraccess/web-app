/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/** Angular Imports */
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnInit, ViewChild, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort, MatSortHeader } from '@angular/material/sort';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable,
  MatTableDataSource
} from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { TranslateService } from '@ngx-translate/core';
import { STANDALONE_SHARED_IMPORTS } from 'app/standalone-shared.module';

/** rxjs Imports */
import { Observable } from 'rxjs';
import { filter, finalize } from 'rxjs/operators';

/** Custom Components */
import { ConfirmationDialogComponent } from 'app/shared/confirmation-dialog/confirmation-dialog.component';
import { SynapseInboxRollbackDialogComponent } from './rollback-dialog/synapse-inbox-rollback-dialog.component';

/** Custom Services */
import { AuthenticationService } from 'app/core/authentication/authentication.service';
import { SynapseInboxService } from './synapse-inbox.service';

/** Custom Models */
import { InboxRow } from './synapse-inbox.model';
import { toInboxRow } from './synapse-inbox-presentation';
import { canRollBackInboxMessage } from './synapse-inbox-permissions';

type LoadError = 'FORBIDDEN' | 'FAILED' | null;

/**
 * The messages Synapse could not deliver to Fineract, with the operator's two resolutions: retry once the Fineract
 * cause is fixed, or fail the message and roll its transaction back. Nothing here edits a ledger directly.
 */
@Component({
  selector: 'mifosx-synapse-inbox',
  templateUrl: './synapse-inbox.component.html',
  styleUrls: ['./synapse-inbox.component.scss'],
  imports: [
    ...STANDALONE_SHARED_IMPORTS,
    FaIconComponent,
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    MatSort,
    MatSortHeader,
    MatPaginator,
    MatProgressBar,
    MatTooltip
  ]
})
export class SynapseInboxComponent implements OnInit, AfterViewInit {
  private service = inject(SynapseInboxService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private translate = inject(TranslateService);
  private authentication = inject(AuthenticationService);

  readonly displayedColumns = [
    'status',
    'eventType',
    'accountId',
    'amount',
    'error',
    'attempts',
    'createdAt',
    'actions'
  ];
  readonly dataSource = new MatTableDataSource<InboxRow>([]);
  readonly canRollBack = canRollBackInboxMessage(this.authentication.getCredentials()?.permissions ?? []);

  loading = false;
  loadError: LoadError = null;
  /** Ids of rows with an action in flight, so a second click cannot repeat it. */
  private readonly busy = new Set<string>();

  @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;
  @ViewChild(MatSort, { static: true }) sort!: MatSort;

  ngOnInit(): void {
    this.refresh();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  applyFilter(filterValue: string): void {
    this.dataSource.filter = (filterValue ?? '').trim().toLowerCase();
  }

  refresh(): void {
    this.loading = true;
    this.service
      .getUnresolved()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (messages) => {
          this.loadError = null;
          this.dataSource.data = messages.map(toInboxRow);
        },
        error: (error: HttpErrorResponse) => (this.loadError = error.status === 403 ? 'FORBIDDEN' : 'FAILED')
      });
  }

  isBusy(row: InboxRow): boolean {
    return this.busy.has(row.id);
  }

  retry(row: InboxRow): void {
    this.dialog
      .open(ConfirmationDialogComponent, {
        data: {
          heading: this.text('labels.heading.Retry inbox message'),
          dialogContext: this.text('labels.text.Retry inbox message prompt', { eventType: row.eventType })
        }
      })
      .afterClosed()
      .pipe(filter((result) => result?.confirm === true))
      .subscribe(() => this.run(row, this.service.retry(row.id), 'labels.text.Inbox message queued for retry'));
  }

  failAndRollBack(row: InboxRow): void {
    this.dialog
      .open<SynapseInboxRollbackDialogComponent, InboxRow, string>(SynapseInboxRollbackDialogComponent, {
        data: row,
        width: '540px'
      })
      .afterClosed()
      .pipe(filter((reason): reason is string => !!reason))
      .subscribe((reason) =>
        this.run(row, this.service.failAndRollBack(row.id, reason), 'labels.text.Inbox message rolled back')
      );
  }

  private run(row: InboxRow, action: Observable<unknown>, doneKey: string): void {
    this.busy.add(row.id);
    action.pipe(finalize(() => this.busy.delete(row.id))).subscribe({
      next: () => {
        this.notify(this.text(doneKey));
        this.refresh();
      },
      error: (error: HttpErrorResponse) => this.notify(refusalOf(error) ?? this.text('labels.text.Inbox action failed'))
    });
  }

  private notify(message: string): void {
    this.snackBar.open(message, this.text('labels.buttons.Close'), { duration: 8000 });
  }

  private text(key: string, params?: Record<string, unknown>): string {
    return this.translate.instant(key, params);
  }
}

/** Synapse explains a refusal in `defaultUserMessage`; anything else is not worth showing an operator. */
function refusalOf(error: HttpErrorResponse): string | null {
  const message = error.error?.defaultUserMessage ?? error.error?.errors?.[0]?.defaultUserMessage;
  return typeof message === 'string' && message.length > 0 ? message : null;
}
