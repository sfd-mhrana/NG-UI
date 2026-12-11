import { booleanAttribute, Component, computed, forwardRef, input, numberAttribute, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-toggleswitch',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ToggleSwitchComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <button
      type="button"
      role="switch"
      [id]="inputId()"
      [attr.aria-checked]="checked()"
      [disabled]="isDisabled()"
      [attr.aria-readonly]="readonly() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.tabindex]="isDisabled() ? -1 : tabindex()"
      (click)="toggle()"
      [class]="trackClass()"
    >
      <span [class]="thumbClass()"></span>
    </button>
  `,
})
export class ToggleSwitchComponent implements ControlValueAccessor {
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>('');
  readonly trueValue = input<unknown>(true);
  readonly falseValue = input<unknown>(false);
  readonly inputId = input<string>('');
  readonly size = input<'small' | 'large' | null>(null);
  readonly tabindex = input(0, { transform: numberAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly _checked = signal(false);
  readonly checked = this._checked.asReadonly();

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly hostClass = computed(() => `inline-block ${this.styleClass()}`);

  readonly trackClass = computed(() => {
    const sizing = this.size() === 'small' ? 'h-5 w-9' : this.size() === 'large' ? 'h-7 w-14' : 'h-6 w-11';
    const cursor = this.readonly() ? 'cursor-default' : 'cursor-pointer';
    const base = `relative inline-flex items-center ${cursor} ${sizing} shrink-0 rounded-full border-2 transition-colors duration-[var(--f-transition-duration)] ease-in-out focus:outline-none focus-visible:ring-focus disabled:opacity-60 disabled:cursor-not-allowed`;
    const borderClass = this.invalid() ? 'border-red-400' : 'border-transparent';
    return `${base} ${borderClass} ${this.checked() ? 'bg-primary' : 'bg-(--f-form-field-border-color)'}`;
  });

  readonly thumbClass = computed(() => {
    const sizing = this.size() === 'small' ? 'h-3.5 w-3.5' : this.size() === 'large' ? 'h-5 w-5' : 'h-4 w-4';
    const checkedTranslate = this.size() === 'small' ? 'translate-x-[18px]' : this.size() === 'large' ? 'translate-x-8' : 'translate-x-6';
    const base = 'pointer-events-none block rounded-full bg-white shadow transform transition duration-200 ease-in-out ring-0';
    return `${base} ${sizing} ${this.checked() ? checkedTranslate : 'translate-x-0.5'}`;
  });

  toggle(): void {
    if (this.isDisabled() || this.readonly()) return;
    const v = !this.checked();
    this._checked.set(v);
    this._onChange(v ? this.trueValue() : this.falseValue());
    this._onTouched();
  }

  writeValue(val: unknown): void { this._checked.set(val === this.trueValue()); }
  registerOnChange(fn: (v: unknown) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
