import { Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate';
import { FButtonDirective, DYNAMIC_DIALOG_DATA, DYNAMIC_DIALOG_REF } from '@flusys/ng-ui';

@Component({
  selector: 'lib-dynamic-dialog-demo-content',
  imports: [FButtonDirective, TranslatePipe],
  template: `
    <p class="text-sm text-(--f-text-muted-color) mb-4">{{ data?.message }}</p>
    <div class="flex justify-end">
      <button fButton size="small" (click)="ref.close('confirmed')">{{ 'showcase.overlay.dynamicdialog.close' | translate }}</button>
    </div>
  `,
})
export class DynamicDialogDemoContentComponent {
  readonly ref = inject(DYNAMIC_DIALOG_REF);
  readonly data = inject(DYNAMIC_DIALOG_DATA, { optional: true }) as { message: string } | null;
}
