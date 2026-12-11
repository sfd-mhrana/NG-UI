import { Component, computed, input } from '@angular/core';

const FLUID_DESCENDANT_CLASSES =
  '[&_input]:w-full [&_textarea]:w-full [&_button]:w-full [&_select]:w-full ' +
  '[&_f-select]:w-full [&_f-multiselect]:w-full [&_f-autocomplete]:w-full ' +
  '[&_f-cascadeselect]:w-full [&_f-treeselect]:w-full [&_f-inputnumber]:w-full ' +
  '[&_f-inputotp]:w-full [&_f-colorpicker]:w-full [&_f-datepicker]:w-full ' +
  '[&_f-password]:w-full [&_f-splitbutton]:w-full [&_f-togglebutton]:w-full ' +
  '[&_f-toggleswitch]:w-full [&_f-selectbutton]:w-full [&_f-knob]:w-full [&_f-button]:w-full';

@Component({
  selector: 'f-fluid',
  host: { '[class]': 'hostClass()' },
  template: `<ng-content></ng-content>`,
})
export class FluidComponent {
  readonly styleClass = input<string>('');

  readonly hostClass = computed(
    () => `block w-full ${FLUID_DESCENDANT_CLASSES} ${this.styleClass()}`,
  );
}
