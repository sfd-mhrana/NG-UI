import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'f-inputgroup',
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `<ng-content></ng-content>`,
})
export class InputGroupComponent {
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly hostClass = computed(() => [
    'flex items-stretch w-full',
    '[&>*]:rounded-none [&>*:first-child]:rounded-s-lg [&>*:last-child]:rounded-e-lg [&>*:not(:first-child)]:-ms-px',
    '[&>*:focus-within]:z-10 [&>*:focus-visible]:z-10',
    '[&>f-button>button]:rounded-none [&>f-button:first-child>button]:rounded-s-lg [&>f-button:last-child>button]:rounded-e-lg [&>f-button:not(:first-child)>button]:-ms-px [&>f-button>button:focus-visible]:z-10',
    this.styleClass(),
  ].join(' '));
}

@Component({
  selector: 'f-inputgroupaddon',
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `<ng-content></ng-content>`,
})
export class InputGroupAddonComponent {
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly hostClass = computed(
    () => `inline-flex items-center justify-center px-3 text-sm text-(--f-text-muted-color) bg-(--f-content-hover-background) border border-(--f-content-border-color) ${this.styleClass()}`,
  );
}
