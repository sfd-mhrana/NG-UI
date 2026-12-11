import { booleanAttribute, Component, computed, contentChild, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type ProgressbarSeverity =
  | 'success'
  | 'info'
  | 'warn'
  | 'danger'
  | 'secondary'
  | 'contrast'
  | null;
export type ProgressbarMode = 'determinate' | 'indeterminate';

@Component({
  selector: 'f-progressbar',
  imports: [NgTemplateOutlet],
  styles: [
    `
      @keyframes indeterminate-slide {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(500%);
        }
      }
      .indeterminate-bar {
        animation: indeterminate-slide 1.4s ease-in-out infinite;
      }
    `,
  ],
  host: { '[class]': 'hostClass()' },
  template: `
    <div
      class="relative w-full h-2 bg-(--f-content-border-color) rounded-lg overflow-hidden"
      role="progressbar"
      [attr.aria-valuemin]="0"
      [attr.aria-valuemax]="100"
      [attr.aria-valuenow]="mode() === 'determinate' ? value() : null"
    >
      @if (mode() === 'indeterminate') {
        <div [class]="barClass()" [style]="barStyle()"></div>
      } @else {
        <div [class]="barClass()" [style.width]="value() + '%'" [style]="barStyle()">
          @if (valueTemplate()) {
            <ng-container [ngTemplateOutlet]="valueTemplate()" [ngTemplateOutletContext]="{ $implicit: value() }" />
          } @else if (showValue()) {
            <span class="text-xs font-semibold text-primary-contrast whitespace-nowrap px-1">{{ value() }}{{ unit() }}</span>
          }
        </div>
      }
    </div>
  `,
})
export class ProgressbarComponent {
  readonly value = input<number>(0);
  readonly mode = input<ProgressbarMode>('determinate');
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly unit = input<string>('%');
  readonly severity = input<ProgressbarSeverity>(null);
  readonly color = input<string>('');
  readonly styleClass = input<string>('');

  readonly valueTemplate = contentChild<TemplateRef<{ $implicit: number }>>('value');

  readonly hostClass = computed(() => `block w-full relative z-999999 ${this.styleClass()}`);

  readonly barClass = computed(() => {
    const base = 'h-full rounded-lg transition-all duration-500 ease-out flex items-center justify-center overflow-hidden';
    const anim = this.mode() === 'indeterminate' ? 'absolute inset-y-0 w-1/3 indeterminate-bar' : '';
    if (this.color()) return `${base} ${anim}`;
    const colorMap: Record<string, string> = {
      success: 'bg-green-500',
      info: 'bg-sky-500',
      warn: 'bg-amber-500',
      danger: 'bg-red-500',
      secondary: 'bg-surface-400 dark:bg-surface-500',
      contrast: 'bg-surface-950',
    };
    const sev = this.severity();
    return `${base} ${anim} ${sev ? (colorMap[sev] ?? colorMap['secondary']) : 'bg-primary'}`;
  });

  readonly barStyle = computed(() => {
    const c = this.color();
    return c ? { background: c } : null;
  });
}
