import { Component, computed, contentChild, contentChildren, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { BadgeSeverity } from '../badge/badge.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export interface MeterItem {
  label: string;
  value: number;
  color?: string;
  severity?: BadgeSeverity;
  icon?: string;
}

export type MeterGroupOrientation = 'horizontal' | 'vertical';
export type MeterGroupLabelPosition = 'start' | 'end';

const SEVERITY_COLOR: Record<string, string> = {
  success: 'var(--f-green-500)',
  info: 'var(--f-blue-500)',
  warn: 'var(--f-yellow-500)',
  danger: 'var(--f-red-500)',
  secondary: 'var(--color-surface-400)',
  contrast: 'var(--color-surface-950)',
};

@Component({
  selector: 'f-metergroup',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: {
    '[class]': 'hostClass()',
    role: 'meter',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'totalPercent()',
  },
  template: `
    <div [class]="containerClass()" [style]="style()">
      @if (labelPosition() === 'start') {
        @if (labelTemplateResolved()) {
          <ng-container [ngTemplateOutlet]="labelTemplateResolved()" [ngTemplateOutletContext]="labelContext()" />
        } @else {
          <ng-container [ngTemplateOutlet]="defaultLabelTpl" />
        }
      }

      <div [class]="metersClass()">
        @for (item of values(); track item.label) {
          @if (meterTemplateResolved()) {
            <ng-container [ngTemplateOutlet]="meterTemplateResolved()" [ngTemplateOutletContext]="meterContext(item)" />
          } @else if (item.value > 0) {
            <div
              [class]="orientation() === 'vertical' ? 'w-full transition-all duration-300' : 'h-full transition-all duration-300'"
              [style.width.%]="orientation() === 'horizontal' ? percent(item.value) : null"
              [style.height.%]="orientation() === 'vertical' ? percent(item.value) : null"
              [style.background-color]="segmentColor(item)"
            ></div>
          }
        }
      </div>

      @if (labelPosition() === 'end') {
        @if (labelTemplateResolved()) {
          <ng-container [ngTemplateOutlet]="labelTemplateResolved()" [ngTemplateOutletContext]="labelContext()" />
        } @else {
          <ng-container [ngTemplateOutlet]="defaultLabelTpl" />
        }
      }
    </div>

    <ng-template #defaultLabelTpl>
      <div [class]="orientation() === 'vertical' ? 'flex flex-col gap-2' : 'flex flex-wrap gap-4 mt-3'">
        @for (item of values(); track item.label) {
          <div class="flex items-center gap-2 text-sm">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" [style.background-color]="segmentColor(item)"></span>
            @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color)"></ui-icon> }
            <span class="text-(--f-text-muted-color)">{{ item.label }}</span>
            <span class="font-semibold text-(--f-text-color)">{{ item.value }}</span>
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class MeterGroupComponent {
  readonly values = input<MeterItem[]>([]);
  readonly min = input<number>(0);
  readonly max = input<number>(100);
  readonly orientation = input<MeterGroupOrientation>('horizontal');
  readonly labelPosition = input<MeterGroupLabelPosition>('end');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);
  readonly containerClass = computed(() => (this.orientation() === 'vertical' ? 'inline-flex items-end gap-4' : 'flex flex-col w-full'));
  readonly metersClass = computed(() =>
    this.orientation() === 'vertical'
      ? 'flex flex-col-reverse w-2 h-40 rounded-full overflow-hidden bg-(--f-content-hover-background) shrink-0'
      : 'flex w-full h-2 rounded-full overflow-hidden bg-(--f-content-hover-background)',
  );

  private readonly labelTplRef = contentChild<TemplateRef<unknown>>('label');
  private readonly meterTplRef = contentChild<TemplateRef<unknown>>('meter');
  private readonly fTemplates = contentChildren(FTemplateDirective);

  readonly labelTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.labelTplRef() ?? this.fTemplates().find(t => t.fTemplate() === 'label')?.templateRef ?? null,
  );
  readonly meterTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.meterTplRef() ?? this.fTemplates().find(t => t.fTemplate() === 'meter')?.templateRef ?? null,
  );

  readonly totalPercent = computed(() => this.percent(this.values().reduce((acc, v) => acc + (v.value || 0), 0)));

  percent(value: number): number {
    const min = this.min();
    const range = this.max() - min;
    if (range <= 0) return 0;
    return Math.min(100, Math.max(0, ((value - min) / range) * 100));
  }

  segmentColor(item: MeterItem): string {
    if (item.color) return item.color;
    return item.severity ? (SEVERITY_COLOR[item.severity] ?? 'var(--color-primary)') : 'var(--color-primary)';
  }

  labelContext(): Record<string, unknown> {
    return { $implicit: this.values(), totalPercent: this.totalPercent(), min: this.min(), max: this.max() };
  }

  meterContext(item: MeterItem): Record<string, unknown> {
    return { $implicit: item, percent: this.percent(item.value), orientation: this.orientation() };
  }
}
