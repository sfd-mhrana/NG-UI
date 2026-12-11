import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { InputVariant, InputSize } from '../input-text/input-text.directive';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type PasswordAppendTo = 'self' | 'body';
type PasswordStrengthLevel = 'prompt' | 'weak' | 'medium' | 'strong';

@Component({
  selector: 'f-password',
  imports: [UiIconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PasswordComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <div class="relative">
      <input
        [type]="show() ? 'text' : 'password'"
        [class]="inputClass()"
        [id]="inputId()"
        [placeholder]="placeholder()"
        [value]="value()"
        [disabled]="isDisabled()"
        [attr.aria-invalid]="invalid() && touched() ? 'true' : null"
        [attr.aria-describedby]="ariaDescribedby() || null"
        [attr.autocomplete]="autocomplete() || null"
        (input)="onInput($event)"
        (focus)="handleFocus()"
        (blur)="handleBlur()"
      />
      @if (toggleMask()) {
        <button
          type="button"
          class="inline-flex items-center absolute right-(--f-field-padding-x) top-1/2 -translate-y-1/2 text-(--f-form-field-placeholder-color) hover:text-(--f-text-hover-color) cursor-pointer focus:outline-none focus-visible:ring-focus rounded-sm"
          [attr.aria-label]="show() ? 'Hide password' : 'Show password'"
          [attr.aria-pressed]="show()"
          (click)="toggleShow()"
        >
          <ui-icon [name]="show() ? 'eye-off' : 'eye'" class="text-sm"></ui-icon>
        </button>
      }
    </div>
    @if (feedback() && focused()) {
      <div class="mt-1.5">
        <div class="flex gap-1">
          @for (seg of [0, 1, 2]; track seg) {
            <div class="h-1 flex-1 rounded-full transition-colors" [style.background-color]="seg < strength().segments ? strength().color : 'var(--f-content-border-color)'"></div>
          }
        </div>
        <div class="text-xs mt-1" [style.color]="strength().color" aria-live="polite">{{ strength().label }}</div>
      </div>
    }
  `,
})
export class PasswordComponent implements ControlValueAccessor {
  readonly toggleMask = input(true, { transform: booleanAttribute });
  readonly feedback = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly placeholder = input<string>('');
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly inputStyleClass = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly ariaDescribedby = input<string>('');
  readonly autocomplete = input<string>('');
  readonly variant = input<InputVariant>('outlined');
  readonly size = input<InputSize>(null);
  readonly fluid = input(true, { transform: booleanAttribute });
  readonly appendTo = input<PasswordAppendTo>('self');

  readonly promptLabel = input<string>('Please enter a password');
  readonly weakLabel = input<string>('Weak');
  readonly mediumLabel = input<string>('Medium');
  readonly strongLabel = input<string>('Strong');
  readonly mediumRegex = input<string>('^(((?=.*[a-z])(?=.*[A-Z]))|((?=.*[a-z])(?=.*[0-9]))|((?=.*[A-Z])(?=.*[0-9])))(?=.{6,})');
  readonly strongRegex = input<string>('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.{8,})');

  readonly onBlur = output<void>();
  readonly onFocus = output<void>();

  private readonly _value = signal('');
  readonly value = this._value.asReadonly();
  private readonly _show = signal(false);
  readonly show = this._show.asReadonly();
  private readonly _focused = signal(false);
  readonly focused = this._focused.asReadonly();

  readonly hostClass = computed(() => `block ${this.fluid() ? 'w-full' : 'w-auto'} ${this.styleClass()}`);

  readonly strengthLevel = computed<PasswordStrengthLevel>(() => {
    const v = this.value();
    if (!v) return 'prompt';
    if (new RegExp(this.strongRegex()).test(v)) return 'strong';
    if (new RegExp(this.mediumRegex()).test(v)) return 'medium';
    return 'weak';
  });

  readonly strength = computed(() => {
    switch (this.strengthLevel()) {
      case 'weak': return { segments: 1, label: this.weakLabel(), color: 'var(--f-red-500)' };
      case 'medium': return { segments: 2, label: this.mediumLabel(), color: 'var(--f-yellow-500)' };
      case 'strong': return { segments: 3, label: this.strongLabel(), color: 'var(--f-green-500)' };
      default: return { segments: 0, label: this.promptLabel(), color: 'var(--f-text-muted-color)' };
    }
  });

  readonly inputClass = computed(() => {
    const invalidState = this.invalid() && this.touched();
    const variant = this.variant();
    const size = this.size();

    const stateClass = invalidState
      ? 'border-red-400'
      : variant === 'filled'
        ? 'border-transparent'
        : 'border-(--f-form-field-border-color)';

    const variantClass = variant === 'filled' ? 'bg-(--f-form-field-filled-background)' : 'bg-(--f-form-field-background)';

    const shape = size === 'small' ? 'f-field-sm' : size === 'large' ? 'f-field-lg' : 'f-field';
    const textSize = size === 'small' ? 'text-xs' : size === 'large' ? 'text-base' : 'text-sm';
    const maskPadding = this.toggleMask() ? 'pr-[calc(var(--f-field-padding-x)+1.75rem)]!' : '';

    return [
      'block border',
      this.fluid() ? 'w-full' : 'w-auto',
      shape, maskPadding, textSize,
      variantClass,
      'text-(--f-form-field-color) placeholder:text-(--f-form-field-placeholder-color)',
      'focus:outline-none focus-visible:ring-focus',
      'disabled:opacity-60 disabled:cursor-not-allowed',
      'transition-colors duration-[var(--f-transition-duration)]',
      stateClass,
      this.inputStyleClass(),
    ].filter(Boolean).join(' ');
  });

  private _onChange: (v: string) => void = () => {};
  private _onTouched: () => void = () => {};

  onInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this._value.set(v);
    this._onChange(v);
  }

  handleFocus(): void {
    this._focused.set(true);
    this.onFocus.emit();
  }

  handleBlur(): void {
    this._focused.set(false);
    this._onTouched();
    this.onBlur.emit();
  }

  toggleShow(): void { this._show.update(v => !v); }

  writeValue(v: string): void { this._value.set(v ?? ''); }
  registerOnChange(fn: (v: string) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
