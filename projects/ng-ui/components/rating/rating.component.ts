import { booleanAttribute, Component, computed, forwardRef, input, numberAttribute, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export interface RatingRateEvent {
  value: number;
}

@Component({
  selector: 'f-rating',
  imports: [UiIconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RatingComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <div
      class="inline-flex items-center gap-1"
      role="radiogroup"
      [class.pointer-events-none]="readonly()"
      [class.opacity-60]="isDisabled()"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.aria-readonly]="readonly() || null"
      (keydown)="onKeydown($event)"
    >
      @if (cancel()) {
        <button type="button" class="text-(--f-text-muted-color) hover:text-red-500 cursor-pointer disabled:cursor-default disabled:pointer-events-none disabled:opacity-50" [disabled]="isDisabled()" [attr.aria-label]="'Clear rating'" (click)="applyValue(0)">
          <ui-icon [name]="cancelIcon()"></ui-icon>
        </button>
      }
      @for (star of starsArray(); track star) {
        <button
          type="button"
          role="radio"
          class="text-xl transition-all duration-[var(--f-transition-duration)] hover:scale-110 focus:outline-none focus-visible:ring-focus rounded-sm cursor-pointer disabled:cursor-default disabled:pointer-events-none disabled:opacity-50"
          [class.text-yellow-400]="star <= (hovered() || value())"
          [class.text-(--f-content-border-color)]="star > (hovered() || value())"
          [class.drop-shadow-sm]="star <= (hovered() || value())"
          [disabled]="isDisabled()"
          [attr.aria-checked]="star <= value()"
          [attr.aria-label]="'Rate as ' + star"
          [attr.aria-invalid]="invalid() ? 'true' : null"
          (mouseenter)="onHover(star)"
          (mouseleave)="onHover(0)"
          (click)="setValue(star)"
        ><ui-icon [name]="star <= (hovered() || value()) ? iconOn() : iconOff()"></ui-icon></button>
      }
    </div>
  `,
})
export class RatingComponent implements ControlValueAccessor {
  readonly stars = input(5, { transform: numberAttribute });
  readonly cancel = input(true, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly invalid = input(false, { transform: booleanAttribute });
  readonly iconOn = input<string>('star-fill');
  readonly iconOff = input<string>('star');
  readonly cancelIcon = input<string>('times');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly hostClass = computed(() => `inline-block ${this.styleClass()}`);
  readonly onRate = output<RatingRateEvent>();
  readonly onBlur = output<void>();

  private readonly _value = signal(0);
  readonly value = this._value.asReadonly();
  private readonly _hovered = signal(0);
  readonly hovered = this._hovered.asReadonly();

  readonly starsArray = computed(() => Array.from({ length: this.stars() }, (_, i) => i + 1));

  private _onChange: (v: number) => void = () => {};
  private _onTouched: () => void = () => {};

  onHover(v: number): void {
    if (this.readonly() || this.isDisabled()) return;
    this._hovered.set(v);
  }

  applyValue(v: number): void {
    if (this.readonly() || this.isDisabled()) return;
    const clamped = Math.min(this.stars(), Math.max(0, v));
    this._value.set(clamped);
    this._onChange(clamped);
    this._onTouched();
    this.onRate.emit({ value: clamped });
  }

  setValue(v: number): void {
    if (this.readonly() || this.isDisabled()) return;
    this.applyValue(this.cancel() && v === this.value() ? 0 : v);
  }

  onKeydown(e: KeyboardEvent): void {
    if (this.readonly() || this.isDisabled()) return;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        this.applyValue(this.value() + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        this.applyValue(this.value() - 1);
        break;
      case 'Home':
        e.preventDefault();
        this.applyValue(0);
        break;
      case 'End':
        e.preventDefault();
        this.applyValue(this.stars());
        break;
    }
  }

  writeValue(v: number): void { this._value.set(v ?? 0); }
  registerOnChange(fn: (v: number) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
