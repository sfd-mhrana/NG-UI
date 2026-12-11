import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export interface RadioButtonClickEvent {
  originalEvent: Event;
  value: unknown;
}

export type RadioButtonVariant = 'filled' | 'outlined' | null;
export type RadioButtonSize = 'small' | 'large' | null;

@Component({
  selector: 'f-radiobutton',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RadioButtonComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <label class="inline-flex items-center gap-2 cursor-pointer select-none" [class.opacity-60]="isDisabled()" [class.pointer-events-none]="isDisabled()">
      <div class="relative">
        <input type="radio"
          class="sr-only peer"
          [id]="inputId()"
          [name]="name()"
          [value]="value()"
          [checked]="isChecked()"
          [disabled]="isDisabled()"
          [attr.aria-checked]="isChecked()"
          [attr.aria-readonly]="readonly() || null"
          (click)="onInputClick($event)"
          (change)="onChange($event)"
          (blur)="handleBlur()"
        />
        <div [class]="boxClass()">
          @if (isChecked()) {
            <div [class]="dotClass()"></div>
          }
        </div>
      </div>
      @if (label()) { <span class="text-sm text-(--f-text-color)">{{ label() }}</span> }
    </label>
  `,
})
export class RadioButtonComponent implements ControlValueAccessor {
  readonly name = input<string>('');
  readonly value = input<unknown>(null);
  readonly label = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly readonly = input(false, { transform: booleanAttribute });
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly variant = input<RadioButtonVariant>(null);
  readonly size = input<RadioButtonSize>(null);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly hostClass = computed(() => `block ${this.styleClass()}`);
  readonly onClick = output<RadioButtonClickEvent>();
  readonly onBlur = output<void>();

  readonly boxClass = computed(() => {
    const sizing = this.size() === 'small' ? 'w-4 h-4' : this.size() === 'large' ? 'w-6 h-6' : 'w-5 h-5';
    const base = `rounded-full border-2 flex items-center justify-center
                  peer-checked:border-primary
                  peer-focus-visible:ring-focus
                  transition-all duration-[var(--f-transition-duration)] shadow-sm`;
    const unchecked = this.variant() === 'filled'
      ? 'bg-(--f-content-hover-background) border-transparent'
      : 'bg-(--f-form-field-background) border-(--f-form-field-border-color)';
    const invalidClass = this.invalid() ? 'border-red-400' : '';
    return `${sizing} ${base} ${unchecked} ${invalidClass}`;
  });

  readonly dotClass = computed(() => {
    const sizing = this.size() === 'small' ? 'w-2 h-2' : this.size() === 'large' ? 'w-3 h-3' : 'w-2.5 h-2.5';
    return `${sizing} rounded-full bg-primary transition-transform duration-[var(--f-transition-duration)] scale-100`;
  });

  private readonly _modelValue = signal<unknown>(null);
  readonly modelValue = this._modelValue.asReadonly();
  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};

  isChecked(): boolean { return this.modelValue() === this.value(); }

  onInputClick(event: Event): void {
    if (this.readonly()) event.preventDefault();
  }

  onChange(e: Event): void {
    if (this.readonly()) return;
    this._modelValue.set(this.value());
    this._onChange(this.modelValue());
    this._onTouched();
    this.onClick.emit({ originalEvent: e, value: this.modelValue() });
  }

  handleBlur(): void { this._onTouched(); this.onBlur.emit(); }

  writeValue(v: unknown): void { this._modelValue.set(v); }
  registerOnChange(fn: (v: unknown) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
