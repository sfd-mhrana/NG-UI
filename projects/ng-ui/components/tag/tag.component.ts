import { booleanAttribute, Component, computed, contentChild, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';

export type TagSeverity =
  | 'success'
  | 'info'
  | 'warn'
  | 'danger'
  | 'secondary'
  | 'contrast'
  | null;

@Component({
  selector: 'f-tag',
  imports: [UiIconComponent, NgTemplateOutlet],
  template: `
    <span
      [class]="classes()"
      [style]="style()"
      [style.background-color]="colorBackground()"
      [style.color]="color() || null"
      role="status"
    >
      @if (iconTemplate()) {
        <ng-container [ngTemplateOutlet]="iconTemplate()"></ng-container>
      } @else if (icon()) {
        <ui-icon [name]="icon()" class="text-xs"></ui-icon>
      }
      @if (value()) {
        <span>{{ value() }}</span>
      }
      <ng-content></ng-content>
    </span>
  `,
  host: {
    class: 'block',
  },
})
export class TagComponent {
  readonly value = input<string>('');
  readonly severity = input<TagSeverity>(null);
  readonly icon = input<string>('');
  readonly rounded = input(false, { transform: booleanAttribute });
  /** Overrides severity with a custom background/text color (e.g. a per-entity color). */
  readonly color = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly iconTemplate = contentChild<TemplateRef<unknown>>('icon');

  readonly classes = computed(() => {
    const r = this.rounded();
    const base = `inline-flex items-center justify-center gap-1 px-2 py-1 text-sm font-bold leading-none ${r ? 'rounded-full' : 'rounded-lg'} ${this.styleClass()}`;
    if (this.color()) return base;
    const colorMap: Record<string, string> = {
      success: 'bg-green-100 text-green-700',
      info: 'bg-sky-100 text-sky-700',
      warn: 'bg-amber-100 text-amber-700',
      danger: 'bg-red-100 text-red-700',
      secondary: 'bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-300',
      contrast: 'bg-surface-950 text-surface-0',
    };
    const sev = this.severity();
    return `${base} ${sev ? (colorMap[sev] ?? colorMap['secondary']) : colorMap['secondary']}`;
  });

  readonly colorBackground = computed(() => {
    const c = this.color();
    return c ? `${c}22` : null;
  });
}
