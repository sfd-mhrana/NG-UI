import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export interface CheckboxChangeEvent {
  checked: boolean;
  originalEvent: Event;
}

export type CheckboxVariant = 'filled' | 'outlined' | null;
export type CheckboxSize = 'small' | 'large' | null;

@Component({
  selector: 'f-checkbox',
  imports: [UiIconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CheckboxComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <label class="inline-flex items-center gap-2 cursor-pointer select-none" [class.opacity-60]="isDisabled()" [class.pointer-events-none]="isDisabled()">
      <div class="relative shrink-0">
        <input
          type="checkbox"
          class="sr-only peer"
          [id]="inputId()"
          [checked]="checked()"
          [disabled]="isDisabled()"
          [indeterminate]="indeterminate()"
          [attr.aria-checked]="indeterminate() ? 'mixed' : checked()"
          [attr.aria-readonly]="readonly() || null"
          (click)="onInputClick($event)"
          (change)="onChange($event)"
          (blur)="handleBlur()"
        />
        <div [class]="boxClass()">
          @if (indeterminate()) {
            <ui-icon name="minus" [size]="iconSize()" class="text-primary-contrast"></ui-icon>
          } @else if (checked()) {
            <ui-icon name="check" [size]="iconSize()" class="text-primary-contrast"></ui-icon>
          }
        </div>
      </div>
      @if (label()) {
        <span class="text-sm text-(--f-text-color) leading-none">{{ label() }}</span>
      }
    </label>
  `,
})
export class CheckboxComponent implements ControlValueAccessor {
  readonly label = input<string>('');
  readonly binary = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly readonly = input(false, { transform: booleanAttribute });
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly variant = input<CheckboxVariant>(null);
  readonly size = input<CheckboxSize>(null);
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly hostClass = computed(() => `block ${this.styleClass()}`);
  readonly onChangeEvent = output<CheckboxChangeEvent>({ alias: 'onChange' });
  readonly onBlur = output<void>();
  // Satisfies Angular Signal Forms' `touch` output so the `Field` directive
  // can mark the bound field touched on blur when used via [formField].
  readonly touch = output<void>();

  // Must be a ModelSignal (not a private-writable/public-readonly pair) to
  // satisfy Angular Signal Forms' FormCheckboxControl contract for [formField].
  readonly checked = model(false);

  readonly iconSize = computed(() => (this.size() === 'small' ? 12 : this.size() === 'large' ? 18 : 14));

  readonly boxClass = computed(() => {
    const sizing = this.size() === 'small' ? 'w-4 h-4' : this.size() === 'large' ? 'w-6 h-6' : 'w-5 h-5';
    const base = `rounded-sm border-2 flex items-center justify-center transition-all duration-[var(--f-transition-duration)] shadow-sm
                  peer-checked:bg-primary peer-checked:border-primary
                  peer-focus-visible:ring-focus`;
    const unchecked = this.variant() === 'filled'
      ? 'bg-(--f-content-hover-background) border-transparent'
      : 'bg-(--f-form-field-background) border-(--f-form-field-border-color)';
    const active = this.indeterminate() ? 'bg-primary border-primary' : '';
    const invalidClass = this.invalid() && this.touched() ? 'border-red-400' : '';
    return `${sizing} ${base} ${unchecked} ${active} ${invalidClass}`;
  });

  private _onChange: (v: boolean) => void = () => {};
  private _onTouched: () => void = () => {};

  onInputClick(event: Event): void {
    if (this.readonly()) event.preventDefault();
  }

  onChange(event: Event): void {
    if (this.readonly()) return;
    const v = (event.target as HTMLInputElement).checked;
    this.checked.set(v);
    this._onChange(v);
    this._onTouched();
    this.onChangeEvent.emit({ checked: v, originalEvent: event });
  }

  handleBlur(): void { this._onTouched(); this.onBlur.emit(); this.touch.emit(); }

  writeValue(val: boolean): void { this.checked.set(!!val); }
  registerOnChange(fn: (v: boolean) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
