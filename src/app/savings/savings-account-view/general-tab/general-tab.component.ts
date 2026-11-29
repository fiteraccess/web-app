/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SavingsService } from '../../savings.service';
import { GoalSavingsSummary } from '../../models/goal-savings-summary.model';
import { ActivatedRoute, Router } from '@angular/router';
import { Currency } from 'app/shared/models/general.model';
import { CurrencyPipe } from '@angular/common';
import { ExternalIdentifierComponent } from '../../../shared/external-identifier/external-identifier.component';
import { DateFormatPipe } from '../../../pipes/date-format.pipe';
import { FormatNumberPipe } from '../../../pipes/format-number.pipe';
import { YesnoPipe } from '../../../pipes/yesno.pipe';
import { STANDALONE_SHARED_IMPORTS } from 'app/standalone-shared.module';

@Component({
  selector: 'mifosx-general-tab',
  templateUrl: './general-tab.component.html',
  styleUrls: ['./general-tab.component.scss'],
  imports: [
    ...STANDALONE_SHARED_IMPORTS,
    ExternalIdentifierComponent,
    CurrencyPipe,
    DateFormatPipe,
    FormatNumberPipe,
    YesnoPipe
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GeneralTabComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private savingsService = inject(SavingsService);
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);
  goalSummary: GoalSavingsSummary | null = null;
  goalSummaryError = false;
  isGoal = false;

  isLoading = true;
  isActive = false;
  entityType: string;

  savingsAccountData: any;
  currency: Currency;

  constructor() {
    this.route.parent.parent.data.subscribe((data: { savingsAccountData: any }) => {
      this.savingsAccountData = data.savingsAccountData;
      this.currency = this.savingsAccountData.currency;
      this.isLoading = false;
      this.isGoal = this.savingsAccountData.productCategory === 'GOAL';
      if (this.isGoal) {
        this.goalSummary = null;
        this.goalSummaryError = false;
        this.savingsService
          .getGoalSavingsSummary(this.savingsAccountData.accountNo)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (summary) => {
              this.goalSummary = summary;
              this.cdr.markForCheck();
            },
            error: () => {
              this.goalSummaryError = true;
              this.cdr.markForCheck();
            }
          });
      }
      const status = this.savingsAccountData.status.value;
      this.isActive = status === 'Active';
    });
    if (this.router.url.includes('clients')) {
      this.entityType = 'Client';
    } else if (this.router.url.includes('groups')) {
      this.entityType = 'Group';
    } else if (this.router.url.includes('centers')) {
      this.entityType = 'Center';
    }
  }
}
