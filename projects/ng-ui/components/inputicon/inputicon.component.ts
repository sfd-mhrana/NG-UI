import { Component, computed, inject, input } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { IconFieldComponent } from '../iconfield/iconfield.component';

export type InputIconPosition = 'left' | 'right';

@Component({
  selector: 'f-inputicon',
  imports: [UiIconComponent],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    @if (icon()) {
      <ui-icon [name]="icon()" [size]="17"></ui-icon>
    }
    <ng-content />
  `,
})
export class InputIconComponent {
  private readonly _iconField = inject(IconFieldComponent, { optional: true });

  readonly icon = input<string>('');
  readonly position = input<InputIconPosition>('left');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly _resolvedPosition = computed<InputIconPosition>(
    () => this._iconField?.resolvedPosition() ?? this.position(),
  );

  readonly hostClass = computed(() => {
    const sideClass =
      this._resolvedPosition() === 'right'
        ? 'right-(--f-field-padding-x)'
        : 'left-(--f-field-padding-x)';
    // `position: absolute` blockifies this custom element, so its single
    // inline-flex child (`ui-icon`) would otherwise sit in a line box using
    // the browser's default baseline alignment, not true geometric centering
    // — inline-flex + items-center makes this element itself a flex
    // container so the icon centers against the box's real vertical
    // midpoint instead of ambient font baseline metrics.
    // Geometric center lands 1px low for a search-glass-shaped icon next to
    // text (its visual weight sits toward the bottom via the handle stroke),
    // so nudge up 1px for correct optical alignment.
    return `absolute inline-flex items-center ${sideClass} top-1/2 -translate-y-[calc(50%+1px)] text-(--f-form-field-placeholder-color) ${this.styleClass()}`;
  });
}
