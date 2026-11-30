/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/** Angular Imports */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatCheckbox } from '@angular/material/checkbox';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle
} from '@angular/material/dialog';
import { STANDALONE_SHARED_IMPORTS } from 'app/standalone-shared.module';

/** Custom Models */
import { InboxRow } from '../synapse-inbox.model';

/**
 * Asks why a dead message's transaction must be undone, and has the operator confirm Fineract never posted it.
 * Closes with the reason, or with nothing when cancelled.
 */
@Component({
  selector: 'mifosx-synapse-inbox-rollback-dialog',
  templateUrl: './synapse-inbox-rollback-dialog.component.html',
  styleUrls: ['./synapse-inbox-rollback-dialog.component.scss'],
  imports: [
    ...STANDALONE_SHARED_IMPORTS,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatCheckbox
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SynapseInboxRollbackDialogComponent {
  private dialogRef = inject<MatDialogRef<SynapseInboxRollbackDialogComponent, string>>(MatDialogRef);
  readonly row = inject<InboxRow>(MAT_DIALOG_DATA);

  readonly form = new FormGroup({
    reason: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(500)
      ]
    }),
    confirmFineractAbsent: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] })
  });

  submit(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.controls.reason.value.trim());
  }
}
