import { booleanAttribute, Component, computed, contentChild, input, numberAttribute, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';

@Component({
  selector: 'f-blockui',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: {
    '[class]': 'hostClass()',
    '[attr.aria-busy]': 'blocked()',
  },
  styles: [`
    .blockui-mask { transition: opacity var(--f-transition-duration, 0.2s) ease; }
  `],
  template: `
    <ng-content></ng-content>
    <div
      class="blockui-mask absolute inset-0 flex items-center justify-center bg-(--f-content-background)/60 backdrop-blur-[1px] rounded-[inherit]"
      [class.opacity-0]="!blocked()"
      [class.pointer-events-none]="!blocked()"
      [style.z-index]="baseZIndex() || null"
      [class.z-40]="!baseZIndex()"
    >
      @if (contentTemplate()) {
        <ng-container [ngTemplateOutlet]="contentTemplate()" />
      } @else {
        <ui-icon name="loader-circle" [spin]="true" class="text-2xl text-primary"></ui-icon>
      }
    </div>
  `,
})
export class BlockUiComponent {
  readonly blocked = input(false, { transform: booleanAttribute });
  readonly baseZIndex = input(0, { transform: numberAttribute });
  readonly styleClass = input<string>('');

  readonly contentTemplate = contentChild<TemplateRef<unknown>>('content');

  readonly hostClass = computed(() => `relative block ${this.styleClass()}`);
}
