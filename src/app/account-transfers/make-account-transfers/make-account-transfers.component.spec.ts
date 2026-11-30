/**
 * Copyright since 2026 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ClientsService } from 'app/clients/clients.service';
import { Dates } from 'app/core/utils/dates';
import { OrganizationService } from 'app/organization/organization.service';
import { SettingsService } from 'app/settings/settings.service';
import { AccountTransfersService } from '../account-transfers.service';
import { MakeAccountTransfersComponent } from './make-account-transfers.component';

describe('MakeAccountTransfersComponent payment type', () => {
  const paymentTypes = [
    { id: 1, name: 'Cash' },
    { id: 21, name: 'Bank Transfer' }
  ];
  let accountTransfersService: { createAccountTransfer: jest.Mock };
  let organizationService: { getPaymentTypes: jest.Mock };

  /**
   * Builds the component for a savings account transfer and runs ngOnInit, without rendering the template.
   * @param interbank Whether the transfer is interbank.
   * @returns The initialised component.
   */
  function createComponent(interbank: boolean): MakeAccountTransfersComponent {
    accountTransfersService = { createAccountTransfer: jest.fn(() => of({ resourceId: 9 })) };
    organizationService = { getPaymentTypes: jest.fn(() => of(paymentTypes)) };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParams: { accountType: 'fromsavings', savingsId: '725', interbank: String(interbank) } },
            data: of({ accountTransferTemplate: { fromClient: { id: 3, officeId: 1 }, currency: { code: 'NGN' } } })
          }
        },
        { provide: Router, useValue: { navigate: jest.fn(), getCurrentNavigation: (): null => null } },
        { provide: AccountTransfersService, useValue: accountTransfersService },
        { provide: OrganizationService, useValue: organizationService },
        { provide: ClientsService, useValue: {} },
        { provide: TranslateService, useValue: { instant: (key: string) => key } },
        { provide: ChangeDetectorRef, useValue: { detectChanges: jest.fn() } },
        {
          provide: SettingsService,
          useValue: { businessDate: new Date(2026, 10, 29), dateFormat: 'dd MMMM yyyy', language: { code: 'en' } }
        },
        { provide: Dates, useValue: { formatDate: () => '29 November 2026' } }
      ]
    });
    const component = TestBed.runInInjectionContext(() => new MakeAccountTransfersComponent());
    component.ngOnInit();
    return component;
  }

  it('offers the payment types and requires one for an account transfer', () => {
    const component = createComponent(false);

    expect(component.paymentTypeOptions).toEqual(paymentTypes);
    expect(component.transferDetailsForm.get('paymentTypeId')?.hasError('required')).toBe(true);
  });

  it('sends the chosen payment type with the transfer', () => {
    const component = createComponent(false);
    component.accountTransferTemplateData = { fromClient: { id: 3, officeId: 1 }, currency: { code: 'NGN' } };
    component.transferDetailsForm.patchValue({ transferAmount: 7.25, transferDescription: 'rent', paymentTypeId: 21 });

    component.makeTransfer();

    expect(accountTransfersService.createAccountTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ paymentTypeId: 21, transferAmount: 7.25 })
    );
    expect(component.getSelectedPaymentTypeName()).toBe('Bank Transfer');
  });

  it('leaves interbank transfers without a payment type', () => {
    const component = createComponent(true);

    expect(component.transferDetailsForm.get('paymentTypeId')).toBeNull();
    expect(organizationService.getPaymentTypes).not.toHaveBeenCalled();
  });
});
