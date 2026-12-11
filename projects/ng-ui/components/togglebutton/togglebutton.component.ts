import { booleanAttribute, Component, computed, forwardRef, input, numberAttribute, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ButtonSeverity, severitySolidBackground } from '../button/button.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-togglebutton',
  imports: [UiIconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ToggleButtonComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <button
      type="button"
      [class]="buttonClass()"
      [disabled]="isDisabled()"
      [attr.aria-pressed]="checked()"
      [attr.aria-readonly]="readonly() || null"
      [attr.aria-label]="ariaLabel() || null"
      [attr.tabindex]="isDisabled() ? -1 : tabindex()"
      role="switch"
      (click)="toggle()"
    >
      @if (iconPos() === 'left') {
        @if (checked() && onIcon()) { <ui-icon [name]="onIcon()" class="text-sm"></ui-icon> }
        @if (!checked() && offIcon()) { <ui-icon [name]="offIcon()" class="text-sm"></ui-icon> }
      }
      <span>{{ checked() ? onLabel() : offLabel() }}</span>
      @if (iconPos() === 'right') {
        @if (checked() && onIcon()) { <ui-icon [name]="onIcon()" class="text-sm"></ui-icon> }
        @if (!checked() && offIcon()) { <ui-icon [name]="offIcon()" class="text-sm"></ui-icon> }
      }
    </button>
  `,
})
export class ToggleButtonComponent implements ControlValueAccessor {
  readonly onLabel = input<string>('Yes');
  readonly offLabel = input<string>('No');
  readonly onIcon = input<string>('');
  readonly offIcon = input<string>('');
  readonly iconPos = input<'left' | 'right'>('left');
  readonly severity = input<ButtonSeverity>('primary');
  readonly size = input<'small' | 'large' | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>('');
  readonly tabindex = input(0, { transform: numberAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly _checked = signal(false);
  readonly checked = this._checked.asReadonly();
  private _onChange: (v: boolean) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly hostClass = computed(() => `inline-block ${this.styleClass()}`);

  readonly buttonClass = computed(() => {
    const sizing =
      this.size() === 'small' ? 'f-field-sm text-xs' : this.size() === 'large' ? 'f-field-lg text-base' : 'f-field text-sm';
    const base = `inline-flex items-center gap-2 ${sizing} border transition-colors duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed`;
    if (this.checked()) return `${base} ${severitySolidBackground(this.severity())}`;
    const borderClass = this.invalid() ? 'border-red-400' : 'border-(--f-form-field-border-color)';
    return `${base} bg-(--f-form-field-background) text-(--f-text-color) ${borderClass} hover:bg-(--f-content-hover-background)`;
  });

  toggle(): void {
    if (this.isDisabled() || this.readonly()) return;
    const v = !this.checked();
    this._checked.set(v);
    this._onChange(v);
    this._onTouched();
  }

  writeValue(v: boolean): void { this._checked.set(!!v); }
  registerOnChange(fn: (v: boolean) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
