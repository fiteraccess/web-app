/**
 * Copyright since 2026 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { APIRequestContext, request as pwRequest, Request } from '@playwright/test';
import { test, expect } from '../../../fixtures/test-fixtures';
import { createActiveSavingsAccount } from '../../../factories/savings.factory';
import type { CleanupGuard } from '../../../utils/cleanup-guard';

/**
 * Savings transactions read page by page (fork endpoint `GET /savingsaccounts/{id}/transactions/page`).
 *
 * The account is loaded without its history (`associations=charges`), so the transactions tab and the
 * dashboard each read through the paged endpoint. Upstream Apache Fineract has no such endpoint: against
 * it the whole suite skips itself rather than failing.
 *
 * One account with 120 deposits is seeded once and shared by the serial tests below. Deposit `i` is
 * posted on day `i` for 1000 + i, so an amount on screen tells which row and which order it is.
 */

const FINERACT = process.env.E2E_FINERACT_URL || 'https://localhost:8443';
const TENANT = process.env.E2E_TENANT_ID || 'default';
const USERNAME = process.env.E2E_USERNAME || 'mifos';
const PASSWORD = process.env.E2E_PASSWORD || 'password';
const API = '/fineract-provider/api/v1';
const DATE_FORMAT = 'dd MMMM yyyy';

const DEPOSITS = 120;
const REVERSED_AMOUNT = 1005;

/** `dd MMMM yyyy` for day n after 6 January 2024. */
function day(n: number): string {
  const d = new Date(Date.UTC(2024, 0, 6 + n));
  const month = d.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' });
  return `${String(d.getUTCDate()).padStart(2, '0')} ${month} ${d.getUTCFullYear()}`;
}

/** Amount as the table renders it, e.g. 1069 → "1,069". */
function shown(amount: number): string {
  return amount.toLocaleString('en-US');
}

async function apiContext(): Promise<APIRequestContext> {
  return pwRequest.newContext({
    baseURL: FINERACT,
    ignoreHTTPSErrors: true,
    extraHTTPHeaders: {
      'Fineract-Platform-TenantId': TENANT,
      Authorization: `Basic ${Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64')}`,
      'Content-Type': 'application/json'
    }
  });
}

/**
 * True when the backend serves the paged endpoint. For an unknown account the fork answers with a
 * Fineract error body (it has a globalisation code); an unknown route gets a bare servlet 404 instead.
 */
async function hasPagedTransactions(api: APIRequestContext): Promise<boolean> {
  try {
    const res = await api.get(`${API}/savingsaccounts/0/transactions/page?limit=1`);
    if (res.ok()) return true;
    const body = await res.text();
    return body.includes('userMessageGlobalisationCode');
  } catch {
    return false;
  }
}

/** The account is shared across the serial tests, so nothing is torn down after the seeding test. */
const keepSeedData = { register: () => {} } as unknown as CleanupGuard;

test.describe.configure({ mode: 'serial' });

test.describe('Savings transactions paged by cursor', () => {
  let clientId: number;
  let accountId: number;

  test.beforeAll(async () => {
    const api = await apiContext();
    const supported = await hasPagedTransactions(api);
    await api.dispose();
    test.skip(!supported, 'Backend has no /savingsaccounts/{id}/transactions/page endpoint (upstream Fineract).');
  });

  test('the account view does not load the full history', async ({ page, fineractApi, apiSetup }) => {
    test.setTimeout(600_000);
    const api = await apiContext();

    // Some deployments make dateOfBirth and genderId mandatory, so the client is created with both.
    const codes = await (await api.get(`${API}/codes`)).json();
    const genderCode = codes.find((c: any) => c.name === 'Gender');
    const genders = genderCode ? await (await api.get(`${API}/codes/${genderCode.id}/codevalues`)).json() : [];
    const created = await api.post(`${API}/clients`, {
      data: {
        officeId: await fineractApi.getFirstOfficeId(),
        legalFormId: 1,
        firstname: 'Paged',
        lastname: `Transactions${Date.now()}`,
        dateOfBirth: '01 January 1990',
        ...(genders.length ? { genderId: genders[0].id } : {}),
        active: true,
        activationDate: '01 January 2024',
        submittedOnDate: '01 January 2024',
        dateFormat: DATE_FORMAT,
        locale: 'en'
      }
    });
    expect(created.ok(), await created.text()).toBeTruthy();
    clientId = (await created.json()).resourceId;

    const account = await createActiveSavingsAccount(apiSetup, keepSeedData, clientId, {
      submittedOnDate: '03 January 2024',
      activatedOnDate: '05 January 2024'
    });
    accountId = account.resourceId;

    for (let i = 0; i < DEPOSITS; i++) {
      await fineractApi.createSavingsTransaction(accountId, 'deposit', day(i), 1000 + i);
    }

    // Undo one deposit so the reversed filter has something to hide.
    const history = await (await api.get(`${API}/savingsaccounts/${accountId}?associations=transactions`)).json();
    const target = history.transactions.find((t: any) => t.amount === REVERSED_AMOUNT);
    const undo = await api.post(`${API}/savingsaccounts/${accountId}/transactions/${target.id}?command=undo`, {
      data: {
        transactionDate: day(REVERSED_AMOUNT - 1000),
        transactionAmount: 0,
        dateFormat: DATE_FORMAT,
        locale: 'en'
      }
    });
    expect(undo.ok(), await undo.text()).toBeTruthy();
    await api.dispose();

    const accountRequests: string[] = [];
    page.on('request', (r) => {
      if (/\/savingsaccounts\/\d+(\?|$)/.test(r.url())) accountRequests.push(r.url());
    });
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/general`);
    await expect(page.getByRole('tab', { name: /Transactions/i })).toBeVisible({ timeout: 30_000 });
    expect(accountRequests.length).toBeGreaterThan(0);
    for (const url of accountRequests) {
      expect(url, 'the account view must not load associations=all').not.toContain('associations=all');
    }
  });

  test('the transactions tab pages by cursor, newest first', async ({ page }) => {
    const pageRequests: Request[] = [];
    page.on('request', (r) => r.url().includes('/transactions/page') && pageRequests.push(r));
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/transactions`);

    const rows = page.locator('table[mat-table] tr[mat-row]');
    const range = page.locator('.mat-mdc-paginator-range-label');
    await expect(rows).toHaveCount(50, { timeout: 30_000 });
    const first = new URL(pageRequests[0].url());
    expect(first.searchParams.get('limit')).toBe('50');
    expect(first.searchParams.get('sortOrder')).toBe('DESC');
    expect(first.searchParams.get('cursor')).toBeNull();

    await expect(rows.first()).toContainText(shown(1000 + DEPOSITS - 1));
    await expect(range).toHaveText(/1\s*–\s*50/);
    const firstRowOfPage1 = await rows.first().innerText();

    const next = page.getByRole('button', { name: /next page/i });
    const previous = page.getByRole('button', { name: /previous page/i });
    await next.click();
    await expect(range).toHaveText(/51\s*–\s*100/);
    await expect(rows.first()).toContainText(shown(1069));
    expect(new URL(pageRequests.at(-1)!.url()).searchParams.get('cursor')).toBeTruthy();
    // Row numbers continue across pages.
    await expect(rows.first().locator('td').first()).toHaveText('51');

    await next.click();
    // The undone deposit stays as a reversed row, so page 3 holds 101–120 and is the last.
    await expect(range).toHaveText(/101\s*–\s*120/);
    await expect(next).toBeDisabled();

    // Visited pages are revisited with the cursors already issued.
    await previous.click();
    await previous.click();
    await expect(range).toHaveText(/1\s*–\s*50/);
    expect(await rows.first().innerText()).toBe(firstRowOfPage1);
  });

  test('page size, sort and filters go back to the first page', async ({ page }) => {
    const pageRequests: Request[] = [];
    page.on('request', (r) => r.url().includes('/transactions/page') && pageRequests.push(r));
    const lastParam = (name: string) => new URL(pageRequests.at(-1)!.url()).searchParams.get(name);
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/transactions`);
    const rows = page.locator('table[mat-table] tr[mat-row]');
    const range = page.locator('.mat-mdc-paginator-range-label');
    await expect(rows).toHaveCount(50, { timeout: 30_000 });

    await page.getByRole('button', { name: /next page/i }).click();
    await expect(range).toHaveText(/51\s*–/);

    // The page-size select sits under Material's touch target, which takes the click.
    await page.locator('mat-paginator .mat-mdc-paginator-touch-target').click();
    await page.getByRole('option', { name: '100' }).click();
    await expect(rows).toHaveCount(100);
    await expect(range).toHaveText(/1\s*–\s*100/);
    expect(lastParam('limit')).toBe('100');

    await page.locator('th[mat-header-cell]').filter({ hasText: /Date/ }).first().click();
    await expect.poll(() => lastParam('sortOrder')).toBe('ASC');
    await expect(rows.first()).toContainText(shown(1000));

    await expect(rows.filter({ hasText: shown(REVERSED_AMOUNT) }).first()).toBeVisible();
    await page.getByRole('checkbox', { name: /Hide Reversed/i }).check();
    await expect.poll(() => lastParam('reversed')).toBe('false');
    await expect(rows.filter({ hasText: shown(REVERSED_AMOUNT) })).toHaveCount(0);

    await page.getByRole('checkbox', { name: /Hide Accruals/i }).check();
    await expect.poll(() => lastParam('excludeTypes')).toBe('10');
  });

  test('a failed page load offers Retry and recovers', async ({ page }) => {
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/transactions`);
    const rows = page.locator('table[mat-table] tr[mat-row]');
    const range = page.locator('.mat-mdc-paginator-range-label');
    await expect(rows).toHaveCount(50, { timeout: 30_000 });

    let fail = true;
    await page.route('**/transactions/page**', (route) =>
      fail ? route.fulfill({ status: 500, body: '{}' }) : route.continue()
    );
    await page.getByRole('button', { name: /next page/i }).click();
    await expect(page.getByText('Failed to load transactions')).toBeVisible();
    // The page on screen stays, and the paginator is put back on it.
    await expect(range).toHaveText(/1\s*–\s*50/);
    await expect(rows).toHaveCount(50);

    fail = false;
    await page.getByRole('button', { name: /Retry/i }).click();
    await expect(page.getByText('Failed to load transactions')).toBeHidden();
    await expect(range).toHaveText(/51\s*–\s*100/);
  });

  test('undo actions stay hidden while ledger corrections are off', async ({ page }) => {
    // Tracks app/core/feature-gate/ledger-corrections.ts: update this test when that gate is turned on.
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/transactions`);
    const rows = page.locator('table[mat-table] tr[mat-row]');
    await expect(rows).toHaveCount(50, { timeout: 30_000 });
    await rows.first().locator('button.action-button').click();
    await expect(page.getByRole('menuitem', { name: /View Transaction/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /Undo/i })).toHaveCount(0);
    await page.keyboard.press('Escape');
  });

  test('the dashboard reads the newest page without accruals', async ({ page }) => {
    const pageRequests: Request[] = [];
    page.on('request', (r) => r.url().includes('/transactions/page') && pageRequests.push(r));
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/dashboard`);
    await expect.poll(() => pageRequests.length, { timeout: 30_000 }).toBeGreaterThan(0);
    const query = new URL(pageRequests[0].url()).searchParams;
    expect(query.get('limit')).toBe('100');
    expect(query.get('sortOrder')).toBe('DESC');
    expect(query.get('excludeTypes')).toBe('10');
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('No transaction data available')).toHaveCount(0);
  });

  test('a transaction opens from a later page', async ({ page }) => {
    await page.goto(`/#/clients/${clientId}/savings-accounts/${accountId}/transactions`);
    const rows = page.locator('table[mat-table] tr[mat-row]');
    await expect(rows).toHaveCount(50, { timeout: 30_000 });
    await page.getByRole('button', { name: /next page/i }).click();
    await expect(rows.first()).toContainText(shown(1069));
    await rows.first().locator('td').nth(2).click();
    await expect(page).toHaveURL(/\/transactions\/\d+\/general/);
    await expect(page.getByText(shown(1069)).first()).toBeVisible();
  });
});
