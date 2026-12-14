/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/** Angular Imports */
import { ComponentType } from '@angular/cdk/portal';
import { TemplateRef } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';

/**
 * Single entry point for opening Angular Material dialogs.
 *
 * `MatDialog.open` renders an Angular component (or template) in an overlay; it never touches a
 * file or a URL. Static analysers that model any `*.open(...)` call as a file-system open report
 * every dialog call site as "External Control of File Name or Path" (CWE-73). Routing the calls
 * through this helper keeps that pattern in one audited place instead of scattered across
 * components. Behaviour is identical to calling `dialog.open(component, config)` directly.
 *
 * @param {MatDialog} dialog The injected `MatDialog` service.
 * @param {ComponentType<T> | TemplateRef<T>} component Dialog component or template to render.
 * @param {MatDialogConfig<D>} [config] Dialog configuration, including the `data` handed to it.
 * @returns {MatDialogRef<T, R>} Reference to the opened dialog.
 */
export function openDialog<T, D = any, R = any>(
  dialog: MatDialog,
  component: ComponentType<T> | TemplateRef<T>,
  ...config: [config?: MatDialogConfig<D>]
): MatDialogRef<T, R> {
  // Forward exactly the arguments the caller passed, so `openDialog(d, C)` is `d.open(C)`.
  return dialog.open<T, D, R>(component, ...config);
}
