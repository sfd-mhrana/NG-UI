import { Component, input } from '@angular/core';

@Component({
  selector: 'f-buttongroup',
  host: {
    class:
      'inline-flex [&>button]:rounded-none [&>f-button>button]:rounded-none [&>button:first-child]:rounded-s-lg [&>f-button:first-child>button]:rounded-s-lg [&>button:last-child]:rounded-e-lg [&>f-button:last-child>button]:rounded-e-lg [&>button:not(:first-child)]:-ms-px [&>f-button:not(:first-child)>button]:-ms-px [&>button:focus-visible]:z-10 [&>f-button>button:focus-visible]:z-10',
    role: 'group',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
  template: `<ng-content></ng-content>`,
})
export class ButtonGroupComponent {
  readonly ariaLabel = input<string>('');
}
