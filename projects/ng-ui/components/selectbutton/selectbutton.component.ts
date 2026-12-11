import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-selectbutton',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectButtonComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <div
      class="f-selectbutton"
      role="group"
      [class.f-selectbutton-sm]="size() === 'small'"
      [class.f-selectbutton-lg]="size() === 'large'"
      [class.f-selectbutton-invalid]="invalid()"
    >
      @for (opt of options(); track getOptionValue(opt)) {
        <button
          type="button"
          role="button"
          class="f-selectbutton-item"
          [class.f-selectbutton-item-checked]="isSelected(opt)"
          [disabled]="isDisabled() || getOptionDisabled(opt)"
          [attr.aria-pressed]="isSelected(opt)"
          [attr.aria-disabled]="isDisabled() || getOptionDisabled(opt) || null"
          (click)="select(opt, $event)"
          (keydown)="onKeydown($event)"
        >{{ getOptionLabel(opt) }}</button>
      }
    </div>
  `,
  styles: [`
    .f-selectbutton {
      display: inline-flex;
      align-items: stretch;
      background: var(--f-selectbutton-background);
      border: 1px solid var(--f-selectbutton-border-color);
      border-radius: var(--f-border-radius-md);
      padding: var(--f-selectbutton-padding);
      overflow: hidden;
    }
    .f-selectbutton-invalid {
      border-color: var(--f-red-500);
    }
    .f-selectbutton-item {
      border: 0;
      border-inline-start: 1px solid var(--f-selectbutton-divider-color);
      border-radius: var(--f-selectbutton-item-border-radius);
      background: transparent;
      color: var(--f-selectbutton-item-color);
      font-weight: var(--f-selectbutton-font-weight);
      font-size: 0.875rem;
      line-height: 1.25rem;
      padding: max(0px, calc(var(--f-field-padding-y) - var(--f-selectbutton-padding))) 0.875rem;
      cursor: pointer;
      transition:
        background-color var(--f-transition-duration),
        color var(--f-transition-duration),
        box-shadow var(--f-transition-duration);
    }
    .f-selectbutton-item:first-child {
      border-inline-start: 0;
    }
    .f-selectbutton-item:not(.f-selectbutton-item-checked):hover:not(:disabled) {
      color: var(--f-text-color);
      background: var(--f-selectbutton-item-hover-background);
    }
    .f-selectbutton-item:focus-visible {
      outline-width: var(--f-focus-ring-width);
      outline-style: var(--f-focus-ring-style);
      outline-offset: var(--f-focus-ring-offset);
      outline-color: var(--f-focus-ring-color);
    }
    .f-selectbutton-item-checked {
      background: var(--f-selectbutton-checked-background);
      color: var(--f-selectbutton-checked-color);
      box-shadow: var(--f-selectbutton-checked-shadow);
    }
    .f-selectbutton-item:disabled {
      opacity: 0.6;
      cursor: default;
    }
    .f-selectbutton-sm .f-selectbutton-item {
      font-size: 0.75rem;
      line-height: 1rem;
      padding: max(0px, calc(var(--f-field-padding-y) - 0.125rem - var(--f-selectbutton-padding))) 0.7rem;
    }
    .f-selectbutton-lg .f-selectbutton-item {
      font-size: 1rem;
      line-height: 1.5rem;
      padding: max(0px, calc(var(--f-field-padding-y) + 0.25rem - var(--f-selectbutton-padding))) 1.05rem;
    }
  `],
})
export class SelectButtonComponent implements ControlValueAccessor {
  readonly options = input<unknown[]>([]);
  readonly optionLabel = input<string>('label');
  readonly optionValue = input<string>('value');
  readonly optionDisabled = input<string>('disabled');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly invalid = input(false, { transform: booleanAttribute });
  readonly allowEmpty = input(true, { transform: booleanAttribute });
  readonly size = input<'small' | 'large' | ''>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onChange = output<{ value: unknown; originalEvent?: Event }>();

  private _value = signal<unknown>(null);
  private _values = signal<unknown[]>([]);
  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly hostClass = computed(() => `inline-block ${this.styleClass()}`);

  getOptionLabel(opt: unknown): string {
    if (opt === null || opt === undefined) return '';
    if (typeof opt !== 'object') return String(opt);
    return String((opt as Record<string, unknown>)[this.optionLabel()] ?? '');
  }

  getOptionValue(opt: unknown): unknown {
    if (opt === null || opt === undefined) return opt;
    if (typeof opt !== 'object') return opt;
    return (opt as Record<string, unknown>)[this.optionValue()];
  }

  getOptionDisabled(opt: unknown): boolean {
    if (opt === null || opt === undefined || typeof opt !== 'object') return false;
    return !!(opt as Record<string, unknown>)[this.optionDisabled()];
  }

  isSelected(opt: unknown): boolean {
    const v = this.getOptionValue(opt);
    return this.multiple() ? this._values().includes(v) : this._value() === v;
  }

  select(opt: unknown, event?: Event): void {
    if (this.isDisabled() || this.getOptionDisabled(opt)) return;
    const v = this.getOptionValue(opt);
    if (this.multiple()) {
      const cur = this._values();
      const deselecting = cur.includes(v);
      if (deselecting && !this.allowEmpty() && cur.length <= 1) return;
      const next = deselecting ? cur.filter(x => x !== v) : [...cur, v];
      this._values.set(next);
      this._onChange(next);
    } else {
      const deselecting = this._value() === v;
      if (deselecting && !this.allowEmpty()) return;
      this._value.set(deselecting ? null : v);
      this._onChange(deselecting ? null : v);
    }
    this._onTouched();
    this.onChange.emit({ value: this.multiple() ? this._values() : this._value(), originalEvent: event });
  }

  onKeydown(event: KeyboardEvent): void {
    const key = event.key;
    if (key !== 'ArrowRight' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return;
    const buttons = Array.from(
      (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLButtonElement>('button.f-selectbutton-item') ?? [],
    );
    if (!buttons.length) return;
    event.preventDefault();
    const currentIndex = buttons.indexOf(event.currentTarget as HTMLButtonElement);
    let nextIndex = currentIndex;
    if (key === 'ArrowRight' || key === 'ArrowDown') nextIndex = (currentIndex + 1) % buttons.length;
    else if (key === 'ArrowLeft' || key === 'ArrowUp') nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
    else if (key === 'Home') nextIndex = 0;
    else if (key === 'End') nextIndex = buttons.length - 1;
    buttons[nextIndex]?.focus();
  }

  writeValue(v: unknown): void {
    if (this.multiple()) this._values.set(Array.isArray(v) ? v : []);
    else this._value.set(v);
  }
  registerOnChange(fn: (v: unknown) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
