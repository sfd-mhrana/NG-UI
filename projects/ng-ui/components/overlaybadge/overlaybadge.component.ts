import { Component, input } from '@angular/core';
import {
  BadgeComponent,
  BadgeSeverity,
  BadgeSize,
} from '../badge/badge.component';

@Component({
  selector: 'f-overlaybadge',
  imports: [BadgeComponent],
  host: { class: 'block' },
  template: `
    <div class="relative inline-flex items-center justify-center">
      <ng-content></ng-content>
      <f-badge
        [value]="value()"
        [severity]="severity()"
        [size]="size()"
        [styleClass]="styleClass()"
        class="absolute -top-2 -right-2"
      ></f-badge>
    </div>
  `,
})
export class OverlayBadgeComponent {
  readonly value = input<string | number>('');
  readonly severity = input<BadgeSeverity>(null);
  readonly size = input<BadgeSize>(null);
  readonly styleClass = input<string>('');
}
