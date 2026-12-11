import { booleanAttribute, computed, Directive, input } from '@angular/core';

export type InputVariant = 'outlined' | 'filled';
export type InputSize = 'small' | 'large' | null;

@Directive({
  selector: '[fInputText]',
  host: {
    '[class]': 'classes()',
    '[attr.aria-invalid]': "invalid() && touched() ? 'true' : null",
  },
})
export class InputTextDirective {
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly variant = input<InputVariant>('outlined');
  readonly size = input<InputSize>(null);
  // Inputs already span full width by default; set false to shrink to content width.
  readonly fluid = input(true, { transform: booleanAttribute });

  readonly classes = computed(() => {
    const invalidState = this.invalid() && this.touched();
    const variant = this.variant();
    const size = this.size();

    const stateClass = invalidState
      ? 'border-red-400'
      : variant === 'filled'
        ? 'border-transparent'
        : 'border-(--f-form-field-border-color)';

    const variantClass = variant === 'filled'
      ? 'bg-(--f-form-field-filled-background)'
      : 'bg-(--f-form-field-background)';

    const textSize = size === 'small' ? 'text-xs' : size === 'large' ? 'text-base' : 'text-sm';
    // Padding, radius and weight come from the active preset — a dense, square
    // preset makes the field dense and square without a class change here. An
    // enclosing f-iconfield overrides the icon side on top of this.
    const shape = size === 'small' ? 'f-field-sm' : size === 'large' ? 'f-field-lg' : 'f-field';

    return [
      'block border',
      this.fluid() ? 'w-full' : 'w-auto',
      shape, textSize,
      variantClass,
      'text-(--f-form-field-color) placeholder:text-(--f-form-field-placeholder-color)',
      'focus:outline-none focus-visible:ring-focus',
      'disabled:opacity-60 disabled:cursor-not-allowed',
      'transition-colors duration-[var(--f-transition-duration)]',
      stateClass,
    ].join(' ');
  });
}
