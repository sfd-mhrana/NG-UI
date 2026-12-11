import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'f-iftalabel',
  host: { '[class]': 'hostClass()' },
  styles: [`
    :host ::ng-deep label {
      position: absolute;
      inset-inline-start: 0.75rem;
      top: 0.4rem;
      font-size: 0.7rem;
      color: var(--f-text-muted-color);
      pointer-events: none;
    }
    :host ::ng-deep input,
    :host ::ng-deep textarea,
    :host ::ng-deep .f-iftalabel-target {
      padding-top: 1.35rem !important;
      padding-bottom: 0.35rem !important;
    }
    :host ::ng-deep textarea ~ label {
      top: 0.5rem;
    }
    :host:has(input.ng-invalid.ng-dirty) ::ng-deep label,
    :host:has(textarea.ng-invalid.ng-dirty) ::ng-deep label {
      color: var(--color-red-400);
    }
  `],
  template: `<ng-content></ng-content>`,
})
export class IftaLabelComponent {
  readonly styleClass = input<string>('');

  readonly hostClass = computed(() => `relative block w-full ${this.styleClass()}`);
}
