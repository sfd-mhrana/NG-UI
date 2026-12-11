import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  input,
  output,
  signal,
  TemplateRef,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type InputOtpSize = 'small' | 'large' | null;

export interface InputOtpChangeEvent {
  value: string;
  originalEvent: Event;
}

export interface InputOtpCellContext {
  $implicit: string;
  index: number;
  events: {
    input: (event: Event) => void;
    keydown: (event: KeyboardEvent) => void;
    paste: (event: ClipboardEvent) => void;
    focus: (event: FocusEvent) => void;
    blur: () => void;
  };
}

@Component({
  selector: 'f-inputotp',
  imports: [NgTemplateOutlet],
  host: { class: 'inline-block' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputOtpComponent), multi: true }],
  template: `
    <div [class]="groupClass()">
      @for (i of indices(); track i) {
        @if (cellTemplate()) {
          <ng-container [ngTemplateOutlet]="cellTemplate()!" [ngTemplateOutletContext]="cellContext(i)"></ng-container>
        } @else {
          <input
            #cell
            inputmode="numeric"
            maxlength="1"
            [attr.aria-label]="'Digit ' + (i + 1)"
            [attr.aria-invalid]="invalid() ? 'true' : null"
            [attr.inputmode]="integerOnly() ? 'numeric' : 'text'"
            [class]="cellClass()"
            [value]="digits()[i] || ''"
            [type]="mask() ? 'password' : 'text'"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            (input)="onDigitInput($event, i)"
            (keydown)="onKeydown($event, i)"
            (paste)="onPaste($event)"
            (focus)="onFocusHandler($event, i)"
            (blur)="handleBlur()"
          />
        }
      }
    </div>
  `,
})
export class InputOtpComponent implements ControlValueAccessor {
  readonly length = input<number>(4);
  readonly mask = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly readonly = input(false, { transform: booleanAttribute });
  readonly integerOnly = input(true, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly size = input<InputOtpSize>(null);
  readonly styleClass = input<string>('');

  readonly onChangeEvent = output<InputOtpChangeEvent>({ alias: 'onChange' });
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<void>();

  readonly cellTemplate = contentChild<TemplateRef<InputOtpCellContext>>('cell');
  readonly cells = viewChildren<ElementRef<HTMLInputElement>>('cell');

  private readonly sizeClass = computed(() => {
    switch (this.size()) {
      case 'small': return 'w-8 h-9 text-sm';
      case 'large': return 'w-12 h-13 text-xl';
      default: return 'w-10 h-11 text-lg';
    }
  });

  readonly groupClass = computed(() => `flex items-center gap-2 ${this.styleClass()}`);

  readonly cellClass = computed(() => {
    const base = `${this.sizeClass()} text-center font-semibold f-field-shape border bg-(--f-form-field-background) text-(--f-form-field-color) focus:outline-none focus-visible:ring-focus transition-colors duration-[var(--f-transition-duration)] disabled:opacity-60 disabled:cursor-not-allowed`;
    const borderClass = this.invalid() ? 'border-red-400' : 'border-(--f-form-field-border-color)';
    return `${base} ${borderClass}`;
  });

  private readonly _digits = signal<string[]>([]);
  readonly digits = this._digits.asReadonly();

  private _onChange: (v: string) => void = () => {};
  private _onTouched: () => void = () => {};

  indices(): number[] {
    return Array.from({ length: this.length() }, (_, i) => i);
  }

  cellContext(i: number): InputOtpCellContext {
    return {
      $implicit: this.digits()[i] || '',
      index: i,
      events: {
        input: (e: Event) => this.onDigitInput(e, i),
        keydown: (e: KeyboardEvent) => this.onKeydown(e, i),
        paste: (e: ClipboardEvent) => this.onPaste(e),
        focus: (e: FocusEvent) => this.onFocusHandler(e, i),
        blur: () => this.handleBlur(),
      },
    };
  }

  onDigitInput(e: Event, i: number): void {
    if (this.readonly()) return;
    const value = (e.target as HTMLInputElement).value;
    const ch = value.slice(-1);
    if (this.integerOnly() && ch && !/[0-9]/.test(ch)) {
      (e.target as HTMLInputElement).value = this.digits()[i] || '';
      return;
    }
    const next = [...this.digits()];
    next[i] = ch;
    this._digits.set(next);
    this.emitValue(e);
    if (ch && i < this.length() - 1) {
      this.cells()[i + 1]?.nativeElement.focus();
    }
  }

  onKeydown(e: KeyboardEvent, i: number): void {
    if (this.readonly()) return;
    if (e.key === 'Backspace') {
      if (!this.digits()[i] && i > 0) {
        e.preventDefault();
        const next = [...this.digits()];
        next[i - 1] = '';
        this._digits.set(next);
        this.emitValue(e);
        this.cells()[i - 1]?.nativeElement.focus();
      }
      return;
    }
    if (e.key === 'ArrowLeft' && i > 0) { this.cells()[i - 1]?.nativeElement.focus(); return; }
    if (e.key === 'ArrowRight' && i < this.length() - 1) { this.cells()[i + 1]?.nativeElement.focus(); return; }
    if (this.integerOnly() && e.key.length === 1 && !/[0-9]/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
    }
  }

  onPaste(e: ClipboardEvent): void {
    if (this.readonly() || this.isDisabled()) return;
    e.preventDefault();
    let text = e.clipboardData?.getData('text') ?? '';
    if (this.integerOnly() && /[^0-9]/.test(text)) {
      text = text.replace(/[^0-9]/g, '');
    }
    const chars = text.split('').slice(0, this.length());
    this._digits.set(chars);
    this.emitValue(e);
    this.cells()[Math.min(chars.length, this.length() - 1)]?.nativeElement.focus();
  }

  onFocusHandler(e: FocusEvent, _i: number): void {
    (e.target as HTMLInputElement).select();
    this.onFocus.emit(e);
  }

  handleBlur(): void {
    this._onTouched();
    this.onBlur.emit();
  }

  private emitValue(originalEvent: Event): void {
    const value = this.digits().join('');
    this._onChange(value);
    this._onTouched();
    this.onChangeEvent.emit({ value, originalEvent });
  }

  writeValue(v: string): void {
    this._digits.set((v ?? '').split('').slice(0, this.length()));
  }
  registerOnChange(fn: (v: string) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
