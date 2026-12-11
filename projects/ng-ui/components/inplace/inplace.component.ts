import { booleanAttribute, Component, input, model, output } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-inplace',
  imports: [UiIconComponent],
  host: { class: 'block', '[attr.aria-live]': "'polite'" },
  template: `
    @if (!active()) {
      <div
        class="inline-flex items-center gap-2 px-2 py-1 rounded-md cursor-pointer hover:bg-(--f-content-hover-background) transition-colors focus:outline-none focus-visible:ring-focus"
        [class.pointer-events-none]="disabled()"
        [class.opacity-60]="disabled()"
        [attr.tabindex]="disabled() ? null : 0"
        role="button"
        [attr.aria-disabled]="disabled() || null"
        (click)="open()"
        (keydown.enter)="open()"
        (keydown.space)="onSpace($event)"
      >
        <ng-content select="[fInplaceDisplay]" />
        @if (!disabled()) { <ui-icon name="pencil" class="text-xs text-(--f-text-muted-color)"></ui-icon> }
      </div>
    } @else {
      <div class="flex items-center gap-2">
        <ng-content select="[fInplaceContent]" />
        @if (closable()) {
          <button
            type="button"
            class="w-6 h-6 flex items-center justify-center rounded-md text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) focus:outline-none focus-visible:ring-focus"
            aria-label="Close"
            (click)="close()"
          >
            <ui-icon name="check" class="text-xs"></ui-icon>
          </button>
        }
      </div>
    }
  `,
})
export class InplaceComponent {
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly closable = input(true, { transform: booleanAttribute });
  readonly active = model(false);

  readonly onActivate = output<void>();
  readonly onDeactivate = output<void>();

  open(): void {
    if (this.disabled() || this.active()) return;
    this.active.set(true);
    this.onActivate.emit();
  }

  close(): void {
    if (this.disabled()) return;
    this.active.set(false);
    this.onDeactivate.emit();
  }

  onSpace(event: Event): void {
    event.preventDefault();
    this.open();
  }
}
