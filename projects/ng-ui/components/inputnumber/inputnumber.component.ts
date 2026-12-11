import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type InputNumberMode = 'decimal' | 'currency';
export type InputNumberButtonLayout = 'stacked' | 'horizontal' | 'vertical';
export type InputNumberCurrencyDisplay = 'symbol' | 'code' | 'name';
export type InputNumberSize = 'small' | 'large' | null;

export interface InputNumberInputEvent {
  originalEvent: Event | null;
  value: number | null;
  formattedValue: string;
}

@Component({
  selector: 'f-inputnumber',
  imports: [UiIconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputNumberComponent), multi: true }],
  host: { class: 'block w-full', '[style]': 'style()' },
  template: `
    <div [class]="wrapperClass()">
      @if (showButtons() && buttonLayout() === 'vertical') {
        <button type="button" class="w-full inline-flex items-center justify-center py-1 bg-(--f-content-hover-background) hover:bg-(--f-content-border-color) text-(--f-text-muted-color) border-b border-(--f-form-field-border-color) transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed" tabindex="-1" [attr.aria-hidden]="true" [disabled]="isDisabled() || readonly()" (click)="increment()">
          <ui-icon name="chevron-up" class="text-[10px]"></ui-icon>
        </button>
      }
      <div class="flex flex-1 items-stretch">
        @if (showButtons() && buttonLayout() === 'horizontal') {
          <button type="button" class="inline-flex items-center justify-center px-2.5 bg-(--f-content-hover-background) hover:bg-(--f-content-border-color) text-(--f-text-muted-color) border-r border-(--f-form-field-border-color) transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed" tabindex="-1" [attr.aria-hidden]="true" [disabled]="isDisabled() || readonly()" (click)="decrement()">
            <ui-icon name="minus" class="text-xs"></ui-icon>
          </button>
        }
        @if (prefix()) {
          <span [class]="addonClass('r')">{{ prefix() }}</span>
        }
        <input
          type="text"
          inputmode="decimal"
          role="spinbutton"
          [class]="inputClass()"
          [id]="inputId()"
          [value]="displayText()"
          [attr.aria-valuemin]="min()"
          [attr.aria-valuemax]="max()"
          [attr.aria-valuenow]="value()"
          [attr.aria-invalid]="invalid() ? 'true' : null"
          [attr.aria-describedby]="ariaDescribedBy() || null"
          [attr.aria-label]="ariaLabel() || null"
          [placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          (input)="onInputChange($event)"
          (focus)="onFocusHandler($event)"
          (blur)="handleBlur()"
          (keydown)="onKeyDownHandler($event)"
        />
        @if (suffix()) {
          <span [class]="addonClass('l')">{{ suffix() }}</span>
        }
        @if (showButtons() && buttonLayout() === 'horizontal') {
          <button type="button" class="inline-flex items-center justify-center px-2.5 bg-(--f-content-hover-background) hover:bg-(--f-content-border-color) text-(--f-text-muted-color) border-l border-(--f-form-field-border-color) transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed" tabindex="-1" [attr.aria-hidden]="true" [disabled]="isDisabled() || readonly()" (click)="increment()">
            <ui-icon name="plus" class="text-xs"></ui-icon>
          </button>
        }
        @if (showButtons() && buttonLayout() === 'stacked') {
          <div class="flex flex-col border-l border-(--f-form-field-border-color)">
            <button type="button" class="flex-1 inline-flex items-center justify-center px-2 bg-(--f-content-hover-background) hover:bg-(--f-content-border-color) text-(--f-text-muted-color) border-b border-(--f-form-field-border-color) transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed" tabindex="-1" [attr.aria-hidden]="true" [disabled]="isDisabled() || readonly()" (click)="increment()">
              <ui-icon name="chevron-up" class="text-[10px]"></ui-icon>
            </button>
            <button type="button" class="flex-1 inline-flex items-center justify-center px-2 bg-(--f-content-hover-background) hover:bg-(--f-content-border-color) text-(--f-text-muted-color) transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed" tabindex="-1" [attr.aria-hidden]="true" [disabled]="isDisabled() || readonly()" (click)="decrement()">
              <ui-icon name="chevron-down" class="text-[10px]"></ui-icon>
            </button>
          </div>
        }
      </div>
      @if (showButtons() && buttonLayout() === 'vertical') {
        <button type="button" class="w-full inline-flex items-center justify-center py-1 bg-(--f-content-hover-background) hover:bg-(--f-content-border-color) text-(--f-text-muted-color) border-t border-(--f-form-field-border-color) transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed" tabindex="-1" [attr.aria-hidden]="true" [disabled]="isDisabled() || readonly()" (click)="decrement()">
          <ui-icon name="chevron-down" class="text-[10px]"></ui-icon>
        </button>
      }
    </div>
  `,
})
export class InputNumberComponent implements ControlValueAccessor {
  readonly mode = input<InputNumberMode>('decimal');
  readonly currency = input<string>('');
  readonly currencyDisplay = input<InputNumberCurrencyDisplay>('symbol');
  readonly locale = input<string>('');
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  readonly step = input<number>(1);
  readonly showButtons = input(false, { transform: booleanAttribute });
  readonly buttonLayout = input<InputNumberButtonLayout>('stacked');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly placeholder = input<string>('');
  readonly prefix = input<string>('');
  readonly suffix = input<string>('');
  readonly useGrouping = input(true, { transform: booleanAttribute });
  readonly minFractionDigits = input<number | null>(null);
  readonly maxFractionDigits = input<number | null>(null);
  readonly size = input<InputNumberSize>(null);
  readonly ariaLabel = input<string>('');
  readonly ariaDescribedBy = input<string>('');
  readonly inputStyleClass = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onInputEvent = output<InputNumberInputEvent>({ alias: 'onInput' });
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<void>();
  readonly onKeyDown = output<KeyboardEvent>();

  private readonly _value = signal<number | null>(null);
  readonly value = this._value.asReadonly();

  private readonly _displayText = signal('');
  readonly displayText = this._displayText.asReadonly();

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  private readonly numberFormat = computed(() => {
    const options: Intl.NumberFormatOptions = {
      style: this.mode(),
      useGrouping: this.useGrouping(),
    };
    if (this.mode() === 'currency') {
      options.currency = this.currency() || 'USD';
      options.currencyDisplay = this.currencyDisplay();
    }
    if (this.minFractionDigits() != null) options.minimumFractionDigits = this.minFractionDigits()!;
    if (this.maxFractionDigits() != null) options.maximumFractionDigits = this.maxFractionDigits()!;
    return new Intl.NumberFormat(this.locale() || undefined, options);
  });

  private readonly textSizeClass = computed(() => (this.size() === 'small' ? 'text-xs' : this.size() === 'large' ? 'text-base' : 'text-sm'));
  // Shared by the input and its prefix/suffix addons so the three stay the same
  // height. Derived from the preset's field padding on the same small/large steps
  // the f-field utilities use — the addons rule out f-field itself, which would
  // also set the inline padding they need to keep at px-2.
  private readonly paddingYClass = computed(() =>
    this.size() === 'small'
      ? 'py-[calc(var(--f-field-padding-y)-0.125rem)]'
      : this.size() === 'large'
        ? 'py-[calc(var(--f-field-padding-y)+0.25rem)]'
        : 'py-(--f-field-padding-y)',
  );

  readonly wrapperClass = computed(() => {
    const stateClass = this.invalid() && this.touched()
      ? 'border-red-400 focus-within:border-red-400'
      : 'border-(--f-form-field-border-color) focus-within:border-primary';
    const directionClass = this.showButtons() && this.buttonLayout() === 'vertical' ? 'flex-col' : 'flex-row';
    return `flex w-full items-stretch ${directionClass} border f-field-shape overflow-hidden focus-within:ring-focus transition-colors duration-[var(--f-transition-duration)] ${stateClass} ${this.styleClass()}`;
  });

  readonly inputClass = computed(
    () => `block px-(--f-field-padding-x) ${this.paddingYClass()} ${this.textSizeClass()} bg-(--f-form-field-background) text-(--f-form-field-color) focus:outline-none w-full min-w-0 disabled:opacity-60 disabled:cursor-not-allowed ${this.inputStyleClass()}`,
  );

  addonClass(border: 'l' | 'r'): string {
    const borderClass = border === 'l' ? 'border-l' : 'border-r';
    return `px-2 ${this.paddingYClass()} ${this.textSizeClass()} text-(--f-text-muted-color) ${borderClass} border-(--f-content-border-color) bg-(--f-content-hover-background)`;
  }

  private _onChange: (v: number | null) => void = () => {};
  private _onTouched: () => void = () => {};

  onInputChange(e: Event): void {
    if (this.readonly()) return;
    const text = (e.target as HTMLInputElement).value;
    this._displayText.set(text);
    const parsed = this.parseValue(text);
    const changed = parsed !== this._value();
    this._value.set(parsed);
    this._onChange(parsed);
    if (changed) {
      this.onInputEvent.emit({ originalEvent: e, value: parsed, formattedValue: text });
    }
  }

  onFocusHandler(e: FocusEvent): void {
    this.onFocus.emit(e);
  }

  onKeyDownHandler(e: KeyboardEvent): void {
    if (!this.readonly() && !this.isDisabled()) {
      switch (e.key) {
        case 'ArrowUp':
          this.spin(1, e);
          e.preventDefault();
          break;
        case 'ArrowDown':
          this.spin(-1, e);
          e.preventDefault();
          break;
        case 'Home':
          if (this.min() != null) {
            this.commitValue(this.min(), e);
            e.preventDefault();
          }
          break;
        case 'End':
          if (this.max() != null) {
            this.commitValue(this.max(), e);
            e.preventDefault();
          }
          break;
        case 'Enter':
          this.commitValue(this.clampOrNull(this.parseValue(this._displayText())), e);
          break;
      }
    }
    this.onKeyDown.emit(e);
  }

  increment(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.spin(1);
  }

  decrement(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.spin(-1);
  }

  handleBlur(): void {
    const parsed = this.clampOrNull(this.parseValue(this._displayText()));
    this._value.set(parsed);
    this._displayText.set(this.formatValue(parsed));
    this._onChange(parsed);
    this._onTouched();
    this.onBlur.emit();
  }

  private spin(dir: number, event?: Event): void {
    const base = this.value() ?? 0;
    const next = this.roundToStep(base + this.step() * dir);
    this.commitValue(this.clamp(next), event);
  }

  private commitValue(newValue: number | null, event?: Event): void {
    const changed = newValue !== this._value();
    this._value.set(newValue);
    this._displayText.set(this.formatValue(newValue));
    this._onChange(newValue);
    if (changed) {
      this.onInputEvent.emit({ originalEvent: event ?? null, value: newValue, formattedValue: this._displayText() });
    }
  }

  private roundToStep(v: number): number {
    const stepStr = this.step().toString();
    const decimals = stepStr.includes('.') ? stepStr.split('.')[1].length : 0;
    const factor = Math.pow(10, decimals);
    return Math.round(v * factor) / factor;
  }

  private clamp(v: number): number {
    let r = v;
    if (this.min() != null) r = Math.max(r, this.min()!);
    if (this.max() != null) r = Math.min(r, this.max()!);
    return r;
  }

  private clampOrNull(v: number | null): number | null {
    return v == null ? null : this.clamp(v);
  }

  private formatValue(value: number | null): string {
    if (value == null || isNaN(value)) return '';
    return this.numberFormat().format(value);
  }

  private parseValue(text: string): number | null {
    if (!text) return null;
    const trimmed = text.trim();
    if (!trimmed) return null;
    const negative = trimmed.charAt(0) === '-';
    const digitsOnly = trimmed.replace(/[^0-9.,]/g, '');
    const lastDot = digitsOnly.lastIndexOf('.');
    const lastComma = digitsOnly.lastIndexOf(',');
    const decimalIndex = Math.max(lastDot, lastComma);
    let normalized: string;
    if (decimalIndex === -1) {
      normalized = digitsOnly.replace(/[.,]/g, '');
    } else {
      const intPart = digitsOnly.slice(0, decimalIndex).replace(/[.,]/g, '');
      const fracPart = digitsOnly.slice(decimalIndex + 1).replace(/[.,]/g, '');
      normalized = `${intPart}.${fracPart}`;
    }
    if (!normalized || normalized === '.') return null;
    const num = Number((negative ? '-' : '') + normalized);
    return isNaN(num) ? null : num;
  }

  writeValue(v: number): void {
    const val = v ?? null;
    this._value.set(val);
    this._displayText.set(this.formatValue(val));
  }
  registerOnChange(fn: (v: number | null) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
