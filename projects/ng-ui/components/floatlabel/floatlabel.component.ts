import { Component, computed, input } from '@angular/core';

export type FloatLabelVariant = 'over' | 'in' | 'on';

@Component({
  selector: 'f-floatlabel',
  host: { '[class]': 'hostClass()' },
  styles: [`
    :host ::ng-deep label {
      position: absolute;
      inset-inline-start: 0.75rem;
      top: 50%;
      transform: translateY(-50%);
      line-height: 1;
      transition: all var(--f-transition-duration, 0.2s) ease;
      pointer-events: none;
      color: var(--f-form-field-placeholder-color);
    }
    :host ::ng-deep textarea ~ label,
    :host:has(::ng-deep textarea) ::ng-deep label {
      top: 0.75rem;
      transform: translateY(0);
    }
    :host ::ng-deep input:has(~ .f-inputicon:first-child) ~ label,
    :host:has(::ng-deep .f-inputicon:first-child) ::ng-deep label {
      inset-inline-start: 2.5rem;
    }

    /* over (default): label floats fully above the field */
    :host(.f-floatlabel-over):has(input:focus) ::ng-deep label,
    :host(.f-floatlabel-over):has(input:not(:placeholder-shown)) ::ng-deep label,
    :host(.f-floatlabel-over):has(textarea:focus) ::ng-deep label,
    :host(.f-floatlabel-over):has(textarea:not(:placeholder-shown)) ::ng-deep label {
      top: -0.6rem;
      font-size: 0.75rem;
      color: var(--f-primary-color, var(--color-primary));
    }

    /* in: label floats up but stays inside the field's padding */
    :host(.f-floatlabel-in) ::ng-deep input,
    :host(.f-floatlabel-in) ::ng-deep textarea {
      padding-block-start: 1.25rem;
      padding-block-end: 0.35rem;
    }
    :host(.f-floatlabel-in):has(input:focus) ::ng-deep label,
    :host(.f-floatlabel-in):has(input:not(:placeholder-shown)) ::ng-deep label,
    :host(.f-floatlabel-in):has(textarea:focus) ::ng-deep label,
    :host(.f-floatlabel-in):has(textarea:not(:placeholder-shown)) ::ng-deep label {
      top: 0.6rem;
      transform: translateY(0);
      font-size: 0.75rem;
      color: var(--f-primary-color, var(--color-primary));
    }

    /* on: label rests exactly on the field's top border, like a notch */
    :host(.f-floatlabel-on):has(input:focus) ::ng-deep label,
    :host(.f-floatlabel-on):has(input:not(:placeholder-shown)) ::ng-deep label,
    :host(.f-floatlabel-on):has(textarea:focus) ::ng-deep label,
    :host(.f-floatlabel-on):has(textarea:not(:placeholder-shown)) ::ng-deep label {
      top: 0;
      transform: translateY(-50%);
      font-size: 0.75rem;
      border-radius: 0.25rem;
      background: var(--f-content-background);
      padding: 0 0.25rem;
      color: var(--f-primary-color, var(--color-primary));
    }

    :host:has(input.ng-invalid.ng-dirty) ::ng-deep label,
    :host:has(textarea.ng-invalid.ng-dirty) ::ng-deep label {
      color: var(--color-red-400);
    }
  `],
  template: `
    <div class="relative w-full">
      <ng-content />
    </div>
  `,
})
export class FloatLabelComponent {
  readonly variant = input<FloatLabelVariant>('over');
  readonly styleClass = input<string>('');

  readonly hostClass = computed(
    () => `block w-full f-floatlabel-${this.variant()} ${this.styleClass()}`,
  );
}
