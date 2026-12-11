import { Component, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '../../../i18n/translate';
import {
  ConfirmationService,
  ConfirmDialog,
  ConfirmPopupComponent,
  DialogComponent,
  DrawerComponent,
  DynamicDialogComponent,
  DynamicDialogService,
  FButtonDirective,
  InplaceComponent,
  InputTextDirective,
  MessageService,
  PopoverComponent,
  ToastComponent,
  TooltipDirective,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';
import { DynamicDialogDemoContentComponent } from '../../components/dynamic-dialog-demo-content/dynamic-dialog-demo-content.component';

@Component({
  selector: 'lib-overlay-demo',
  imports: [
    ConfirmDialog,
    ConfirmPopupComponent,
    DialogComponent,
    DrawerComponent,
    DynamicDialogComponent,
    FButtonDirective,
    InplaceComponent,
    InputTextDirective,
    PopoverComponent,
    ToastComponent,
    TooltipDirective,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.overlay.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.overlay.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.overlay.dialog.title' | translate">
        <button fButton size="small" (click)="dialogVisible.set(true)">Open dialog</button>
        <f-dialog header="Edit profile" [(visible)]="dialogVisible">
          <p class="text-sm text-(--f-text-muted-color)">Dialog body content goes here.</p>
          <ng-template #footer>
            <button fButton size="small" severity="secondary" [outlined]="true" (click)="dialogVisible.set(false)">Cancel</button>
            <button fButton size="small" (click)="dialogVisible.set(false)">Save</button>
          </ng-template>
        </f-dialog>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.drawer.title' | translate">
        <button fButton size="small" severity="secondary" [outlined]="true" (click)="drawerVisible.set(true)">Open drawer</button>
        <f-drawer header="Notifications" [(visible)]="drawerVisible">
          <p class="text-sm text-(--f-text-muted-color)">Drawer content goes here.</p>
        </f-drawer>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.popover.title' | translate">
        <button fButton size="small" severity="secondary" [outlined]="true" (click)="popover.toggle($event)">Toggle popover</button>
        <f-popover #popover>
          <div class="p-3 text-sm">Popover content anchored to the button.</div>
        </f-popover>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.confirm.title' | translate">
        <button fButton size="small" severity="danger" (click)="confirmDelete()">Delete (dialog)</button>
        <button fButton size="small" severity="danger" [outlined]="true" (click)="confirmDeletePopup($event)">Delete (popup)</button>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.dynamicdialog.title' | translate" [description]="'showcase.overlay.dynamicdialog.description' | translate">
        <button fButton size="small" severity="secondary" [outlined]="true" (click)="openDynamicDialog()">Open dynamic dialog</button>
        @if (dynamicResult()) {
          <span class="text-xs text-(--f-text-muted-color)">Result: {{ dynamicResult() }}</span>
        }
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.tooltip.title' | translate">
        <button fButton size="small" severity="secondary" [outlined]="true" fTooltip="This is a tooltip" tooltipPosition="top">Hover me</button>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.inplace.title' | translate">
        <f-inplace>
          <span fInplaceDisplay>Click to edit</span>
          <input fInplaceContent fInputText class="w-40" />
        </f-inplace>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.overlay.toast.title' | translate">
        <button fButton size="small" severity="success" [outlined]="true" (click)="showToast('success')">Success</button>
        <button fButton size="small" severity="info" [outlined]="true" (click)="showToast('info')">Info</button>
        <button fButton size="small" severity="warn" [outlined]="true" (click)="showToast('warn')">Warn</button>
        <button fButton size="small" severity="danger" [outlined]="true" (click)="showToast('error')">Error</button>
      </lib-demo-card>
    </div>

    <!-- ConfirmDialog, ConfirmPopup, Toast and DynamicDialog have no real usage elsewhere
         in the app yet, so their outlets live here instead of the root app shell. -->
    <f-confirmdialog />
    <f-confirmpopup />
    <f-toast />
    <f-dynamicdialog />
  `,
})
export class OverlayDemoComponent {
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly dynamicDialogService = inject(DynamicDialogService);
  private readonly translateAdapter = inject(TranslateService, { optional: true });

  private translate(key: string): string {
    return this.translateAdapter?.translate(key) ?? key;
  }

  readonly dialogVisible = signal(false);
  readonly drawerVisible = signal(false);
  readonly dynamicResult = signal<string | null>(null);

  private readonly toastCopy: Record<'success' | 'info' | 'warn' | 'error', { summary: string; detail: string }> = {
    success: { summary: 'Success', detail: 'Operation completed successfully.' },
    info: { summary: 'Info', detail: 'Here is something you should know.' },
    warn: { summary: 'Warning', detail: 'Please double-check this action.' },
    error: { summary: 'Error', detail: 'Something went wrong.' },
  };

  showToast(severity: 'success' | 'info' | 'warn' | 'error'): void {
    this.messageService.add({ severity, ...this.toastCopy[severity] });
  }

  confirmDelete(): void {
    this.confirmationService.confirm({
      header: 'Delete item',
      message: 'Are you sure you want to delete this item?',
      icon: 'alert-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
    });
  }

  confirmDeletePopup(event: Event): void {
    this.confirmationService.confirm({
      target: event.target,
      message: 'Are you sure?',
      acceptLabel: 'Yes',
      rejectLabel: 'No',
    });
  }

  openDynamicDialog(): void {
    const ref = this.dynamicDialogService.open(DynamicDialogDemoContentComponent, {
      header: this.translate('showcase.overlay.dynamicdialog.header'),
      data: { message: this.translate('showcase.overlay.dynamicdialog.message') },
    });
    ref.onClose.subscribe(result => this.dynamicResult.set(result ? String(result) : null));
  }
}
