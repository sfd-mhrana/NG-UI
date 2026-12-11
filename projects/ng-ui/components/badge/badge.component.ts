import { booleanAttribute, Component, computed, input } from '@angular/core';

export type BadgeSeverity =
  | 'success'
  | 'info'
  | 'warn'
  | 'danger'
  | 'secondary'
  | 'contrast'
  | null;
export type BadgeSize = 'small' | 'large' | 'xlarge' | null;

@Component({
  selector: 'f-badge',
  host: {
    class: 'block',
    '[style.display]': "disabled() ? 'none' : null",
  },
  template: `
    <p [class]="classes()" [style]="style()" role="status" [attr.aria-label]="ariaLabel()">
      {{ value() }}
      <ng-content></ng-content>
    </p>
  `,
})
export class BadgeComponent {
  readonly value = input<string | number | null>('');
  readonly severity = input<BadgeSeverity>(null);
  readonly size = input<BadgeSize>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly isDot = computed(() => {
    const v = this.value();
    return v === null || v === '';
  });

  readonly ariaLabel = computed(() => {
    const v = this.value();
    return v === null || v === '' ? null : String(v);
  });

  readonly classes = computed(() => {
    const sizeMap: Record<string, string> = {
      small: 'min-w-4 h-4 text-[10px]',
      large: 'min-w-6 h-6 text-sm',
      xlarge: 'min-w-7 h-7 text-base',
    };
    const sz = this.size();
    const dimensions = this.isDot()
      ? 'w-2 h-2'
      : `px-1.5 ${sz ? sizeMap[sz] : 'min-w-5 h-5 text-xs'}`;
    const base = `inline-flex items-center justify-center rounded-full font-bold leading-none ${dimensions} ${this.styleClass()}`;
    const colorMap: Record<string, string> = {
      success: 'bg-green-500 text-white',
      info: 'bg-sky-500 text-white',
      warn: 'bg-amber-500 text-white',
      danger: 'bg-red-500 text-white',
      secondary: 'bg-surface-200 dark:bg-surface-700 text-surface-700 dark:text-surface-200',
      contrast: 'bg-surface-950 text-surface-0',
    };
    const sev = this.severity();
    return `${base} ${sev ? (colorMap[sev] ?? colorMap['secondary']) : 'bg-primary text-primary-contrast'}`;
  });
}
