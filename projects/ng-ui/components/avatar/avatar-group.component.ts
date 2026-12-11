import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'f-avatar-group',
  host: {
    class: 'block',
    role: 'group',
  },
  template: `<div [class]="classes()" [style]="style()"><ng-content /></div>`,
})
export class AvatarGroupComponent {
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly classes = computed(() => `flex -space-x-2 ${this.styleClass()}`);
}
