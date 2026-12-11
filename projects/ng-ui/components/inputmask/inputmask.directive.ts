import {
  booleanAttribute,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { InputTextDirective } from '../input-text/input-text.directive';

@Directive({
  selector: '[fInputMask]',
  hostDirectives: [
    { directive: InputTextDirective, inputs: ['invalid', 'touched', 'variant', 'size', 'fluid'] },
  ],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputMaskDirective), multi: true }],
  host: {
    '(input)': 'onInput($event)',
    '(blur)': 'onBlur()',
  },
})
export class InputMaskDirective implements ControlValueAccessor {
  private readonly _el = inject(ElementRef<HTMLInputElement>);

  readonly fInputMask = input<string>('');
  readonly slotChar = input<string>('_');
  readonly autoClear = input(true, { transform: booleanAttribute });
  // When true, the model value is the raw unmasked characters; otherwise it includes mask literals.
  readonly unmask = input(false, { transform: booleanAttribute });
  readonly characterPattern = input<string>('[a-zA-Z]');

  readonly onComplete = output<void>();
  readonly onInputEvent = output<string>({ alias: 'onInput' });

  private _onChange: (v: string) => void = () => {};
  private _onTouched: () => void = () => {};

  private get tokens(): Record<string, RegExp> {
    const pattern = this.characterPattern();
    return {
      '9': /[0-9]/,
      a: new RegExp(pattern),
      '*': new RegExp(`(?:${pattern})|[0-9]`),
    };
  }

  onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    if (el.readOnly) return;
    const formatted = this.format(el.value);
    el.value = formatted;
    const emitValue = this.unmask() ? this.stripLiterals(formatted) : formatted;
    this._onChange(emitValue);
    this.onInputEvent.emit(emitValue);
    if (formatted && this.isComplete(formatted)) this.onComplete.emit();
  }

  onBlur(): void {
    const el = this._el.nativeElement;
    if (this.autoClear() && el.value && !this.isComplete(el.value)) {
      el.value = '';
      this._onChange('');
    }
    this._onTouched();
  }

  private isComplete(value: string): boolean {
    const mask = this.fInputMask();
    if (!mask) return false;
    for (let i = 0; i < mask.length; i++) {
      if (this.tokens[mask[i]] && value[i] === this.slotChar()) return false;
    }
    return true;
  }

  private format(raw: string): string {
    const mask = this.fInputMask();
    if (!mask) return raw;
    const tokens = this.tokens;
    const usedTokenChars = [...mask].filter(c => tokens[c]);
    if (!usedTokenChars.length) return raw;

    const chars = raw.split('').filter(ch => usedTokenChars.some(tc => tokens[tc].test(ch)));
    if (!chars.length) return '';

    let out = '';
    let ci = 0;
    let filledAny = false;
    for (const m of mask) {
      const re = tokens[m];
      if (re) {
        while (ci < chars.length && !re.test(chars[ci])) ci++;
        if (ci >= chars.length) {
          out += this.slotChar();
        } else {
          out += chars[ci];
          ci++;
          filledAny = true;
        }
      } else {
        out += m;
      }
    }
    return filledAny ? out : '';
  }

  private stripLiterals(value: string): string {
    const mask = this.fInputMask();
    if (!mask) return value;
    const tokens = this.tokens;
    let out = '';
    for (let i = 0; i < value.length; i++) {
      if (tokens[mask[i]] && value[i] !== this.slotChar()) out += value[i];
    }
    return out;
  }

  writeValue(v: string): void {
    this._el.nativeElement.value = v ? this.format(v) : '';
  }
  registerOnChange(fn: (v: string) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._el.nativeElement.disabled = isDisabled; }
}
