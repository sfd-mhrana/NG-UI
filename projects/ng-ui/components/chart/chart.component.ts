import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';
import { Chart, registerables } from 'chart.js';

export type ChartType =
  | 'bar'
  | 'line'
  | 'scatter'
  | 'bubble'
  | 'pie'
  | 'doughnut'
  | 'polarArea'
  | 'radar';

export interface ChartDataSelectEvent {
  originalEvent: MouseEvent;
  element: unknown;
  dataset: unknown;
}

@Component({
  selector: 'f-chart',
  host: {
    '[class]': 'hostClass()',
    '[style]': 'style()',
  },
  template: `
    <canvas
      #canvas
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-labelledby]="ariaLabelledBy() || null"
      (click)="onCanvasClick($event)"
    ></canvas>
  `,
})
export class ChartComponent implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);

  readonly type = input<ChartType>('bar');
  readonly data = input<unknown>(null);
  readonly options = input<unknown>({});
  readonly plugins = input<unknown[]>([]);
  readonly width = input<string>('');
  readonly height = input<string>('300');
  readonly responsive = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string>('');
  readonly ariaLabelledBy = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onDataSelect = output<ChartDataSelectEvent>();

  readonly hostClass = computed(() => `block ${this.styleClass()}`);

  readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart | null = null;
  private currentType: string | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      Chart.register(...registerables);
    }

    effect(() => {
      const type = this.type();
      const data = this.data();
      const options = this.options();
      if (!this.chart) return;

      if (this.currentType !== null && type !== this.currentType) {
        this.recreateChart(type, data, options);
        return;
      }

      if (data) this.chart.data = data as Chart['data'];
      this.chart.options = this.mergeOptions(options);
      this.chart.update();
    });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    if (this.height()) canvas.style.height = this.height() + 'px';
    if (this.width()) canvas.style.width = this.width() + 'px';

    this.recreateChart(this.type(), this.data(), this.options());
  }

  onCanvasClick(event: MouseEvent): void {
    if (!this.chart) return;
    const element = this.chart.getElementsAtEventForMode(event, 'nearest', { intersect: true }, false);
    const dataset = this.chart.getElementsAtEventForMode(event, 'dataset', { intersect: true }, false);
    if (element?.[0] && dataset) {
      this.onDataSelect.emit({ originalEvent: event, element: element[0], dataset });
    }
  }

  getCanvas(): HTMLCanvasElement | undefined {
    return this.canvasRef()?.nativeElement;
  }

  getBase64Image(): string | undefined {
    return this.chart?.toBase64Image();
  }

  refresh(): void {
    this.chart?.update();
  }

  private mergeOptions(options: unknown): Chart['options'] {
    const opts = { ...((options as Record<string, unknown>) ?? {}) };
    opts['responsive'] = this.responsive();
    if (this.responsive() && (this.height() || this.width())) {
      opts['maintainAspectRatio'] = false;
    }
    return opts as Chart['options'];
  }

  private recreateChart(type: string, data: unknown, options: unknown): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    this.chart?.destroy();
    this.currentType = type;
    this.chart = new Chart(canvas, {
      type: type as never,
      data: (data ?? { datasets: [] }) as Chart['data'],
      options: this.mergeOptions(options),
      plugins: this.plugins() as never,
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}
