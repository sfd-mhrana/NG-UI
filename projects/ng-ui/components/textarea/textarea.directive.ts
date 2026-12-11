import { afterNextRender, booleanAttribute, computed, Directive, ElementRef, inject, input, output } from '@angular/core';

export type TextareaVariant = 'outlined' | 'filled';

@Directive({
  selector: '[fTextarea]',
  host: {
    '[class]': 'classes()',
    '[attr.aria-invalid]': "invalid() && touched() ? 'true' : null",
    '(input)': 'onInput()',
  },
})
export class TextareaDirective {
  private readonly _el = inject(ElementRef<HTMLTextAreaElement>);

  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly variant = input<TextareaVariant>('outlined');
  // Inputs already span full width by default; set false to shrink to content width.
  readonly fluid = input(true, { transform: booleanAttribute });
  readonly autoResize = input(false, { transform: booleanAttribute });

  readonly onResize = output<void>();

  constructor() {
    afterNextRender(() => {
      if (this.autoResize()) this.resize();
    });
  }

  onInput(): void {
    if (this.autoResize()) this.resize();
  }

  private resize(): void {
    const el = this._el.nativeElement;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    this.onResize.emit();
  }

  readonly classes = computed(() => {
    const invalidState = this.invalid() && this.touched();
    const variant = this.variant();

    const stateClass = invalidState
      ? 'border-red-400'
      : variant === 'filled'
        ? 'border-transparent'
        : 'border-(--f-form-field-border-color)';

    const variantClass = variant === 'filled'
      ? 'bg-(--f-form-field-filled-background)'
      : 'bg-(--f-form-field-background)';

    return [
      'block f-field text-sm border',
      this.fluid() ? 'w-full' : 'w-auto',
      variantClass,
      'text-(--f-form-field-color) placeholder:text-(--f-form-field-placeholder-color)',
      'focus:outline-none focus-visible:ring-focus',
      'disabled:opacity-60 disabled:cursor-not-allowed',
      this.autoResize() ? 'resize-none overflow-hidden' : 'resize-y min-h-20',
      'transition-colors duration-[var(--f-transition-duration)]',
      stateClass,
    ].join(' ');
  });
}
