import { booleanAttribute, Directive, input } from '@angular/core';

export type KeyFilterPreset = 'int' | 'pint' | 'num' | 'pnum' | 'money' | 'hex' | 'alpha' | 'alphanum' | 'email';

const PRESETS: Record<KeyFilterPreset, RegExp> = {
  pint: /\d/,
  int: /[\d-]/,
  pnum: /[\d.]/,
  num: /[\d.-]/,
  money: /[\d.,\s]/,
  hex: /[0-9a-fA-F]/,
  alpha: /[a-zA-Z_]/,
  alphanum: /[a-zA-Z0-9_]/,
  email: /[a-zA-Z0-9_.@-]/,
};

@Directive({
  selector: '[fKeyFilter]',
  host: {
    '(keypress)': 'onKeypress($event)',
    '(paste)': 'onPaste($event)',
  },
})
export class KeyFilterDirective {
  readonly fKeyFilter = input<KeyFilterPreset | RegExp | null>(null);
  readonly validateOnPaste = input(true, { transform: booleanAttribute });

  onKeypress(e: KeyboardEvent): void {
    const filter = this.fKeyFilter();
    if (!filter || e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) return;
    const regex = typeof filter === 'string' ? PRESETS[filter] : filter;
    if (regex && !regex.test(e.key)) e.preventDefault();
  }

  onPaste(e: ClipboardEvent): void {
    const filter = this.fKeyFilter();
    if (!filter || !this.validateOnPaste()) return;
    const regex = typeof filter === 'string' ? PRESETS[filter] : filter;
    const text = e.clipboardData?.getData('text') ?? '';
    if (regex && [...text].some(ch => !regex.test(ch))) e.preventDefault();
  }
}
