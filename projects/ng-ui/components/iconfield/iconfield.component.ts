import { Component, computed, contentChild, input } from '@angular/core';
import { InputIconComponent } from '../inputicon/inputicon.component';

export type IconFieldIconPosition = 'left' | 'right';

@Component({
  selector: 'f-iconfield',
  host: { '[class]': 'hostClass()' },
  template: `<ng-content />`,
})
export class IconFieldComponent {
  private readonly _icon = contentChild(InputIconComponent);

  readonly iconPosition = input<IconFieldIconPosition | ''>('');
  readonly styleClass = input<string>('');

  readonly resolvedPosition = computed<IconFieldIconPosition>(
    () => this.iconPosition() || this._icon()?.position() || 'left',
  );

  readonly hostClass = computed(() => {
    const paddingClass =
      this.resolvedPosition() === 'right'
        ? '[&_input]:pr-[calc(var(--f-field-padding-x)+1.5rem)] [&_textarea]:pr-[calc(var(--f-field-padding-x)+1.5rem)]'
        : '[&_input]:pl-[calc(var(--f-field-padding-x)+1.5rem)] [&_textarea]:pl-[calc(var(--f-field-padding-x)+1.5rem)]';
    return `relative flex items-center ${paddingClass} ${this.styleClass()}`;
  });
}
