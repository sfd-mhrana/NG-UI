import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  contentChildren,
  effect,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export interface SplitterResizeEvent {
  originalEvent: Event;
  sizes: number[];
}

@Component({
  selector: 'f-splitter',
  imports: [NgTemplateOutlet],
  host: { class: 'block h-full w-full' },
  template: `
    <div
      class="f-splitter flex h-full w-full"
      [class.flex-col]="layout() === 'vertical'"
      [class]="styleClass()"
      [style]="style()"
    >
      @if (panelTemplates().length > 0) {
        @for (
          panel of panelTemplates();
          track $index;
          let i = $index;
          let last = $last
        ) {
          <div
            class="f-splitter-panel min-w-0 min-h-0 overflow-auto"
            [style.flex]="panelFlex(i)"
          >
            <ng-container [ngTemplateOutlet]="panel.templateRef" />
          </div>
          @if (!last) {
            <div
              class="f-splitter-gutter"
              [class.f-splitter-gutter--vertical]="layout() === 'vertical'"
              [style.flex]="'0 0 ' + gutterSize() + 'px'"
              role="separator"
              tabindex="0"
              [attr.aria-orientation]="layout()"
              [attr.aria-valuenow]="gutterValueNow(i)"
              (pointerdown)="onGutterPointerDown($event, i)"
              (keydown)="onGutterKeyDown($event, i)"
            ></div>
          }
        }
      } @else {
        <ng-content />
      }
    </div>
  `,
  styles: [
    `
      .f-splitter-gutter {
        background: var(--f-content-border-color);
        cursor: col-resize;
        touch-action: none;
        transition: background-color var(--f-transition-duration);
      }
      .f-splitter-gutter:hover,
      .f-splitter-gutter:active,
      .f-splitter-gutter:focus-visible {
        background: var(--f-primary-color);
        outline: none;
      }
      .f-splitter-gutter--vertical {
        cursor: row-resize;
      }
    `,
  ],
})
export class SplitterComponent {
  readonly layout = input<'horizontal' | 'vertical'>('horizontal');
  readonly panelSizes = input<number[]>([]);
  readonly minSizes = input<number[]>([]);
  readonly gutterSize = input<number>(4);
  readonly step = input<number>(5);
  readonly stateKey = input<string | null>(null);
  readonly stateStorage = input<'session' | 'local'>('session');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onResizeStart = output<SplitterResizeEvent>();
  readonly onResizeEnd = output<SplitterResizeEvent>();

  readonly panelTemplates = contentChildren(FTemplateDirective);

  private readonly platformId = inject(PLATFORM_ID);

  private readonly _sizes = signal<number[]>([]);
  readonly sizes = this._sizes.asReadonly();

  constructor() {
    effect(() => {
      const count = this.panelTemplates().length;
      if (count === 0) return;

      const key = this.stateKey();
      const restored = key ? this.restoreState(key) : null;
      if (restored && restored.length === count) {
        untracked(() => this._sizes.set(restored));
        return;
      }

      const provided = this.panelSizes();
      const initial =
        provided.length === count
          ? [...provided]
          : Array.from({ length: count }, () => 100 / count);
      const total = initial.reduce((sum, size) => sum + size, 0) || 1;
      untracked(() =>
        this._sizes.set(initial.map((size) => (size / total) * 100)),
      );
    });
  }

  panelFlex(index: number): string {
    const count = this.panelTemplates().length || 1;
    const size = this.sizes()[index] ?? 100 / count;
    return `${size} 1 0%`;
  }

  gutterValueNow(index: number): number {
    return Math.round((this.sizes()[index] ?? 0) * 100) / 100;
  }

  onGutterPointerDown(event: PointerEvent, index: number): void {
    event.preventDefault();
    const gutter = event.currentTarget as HTMLElement;
    const container = gutter.parentElement;
    if (!container) return;

    const horizontal = this.layout() !== 'vertical';
    const total = horizontal ? container.clientWidth : container.clientHeight;
    if (total <= 0) return;

    const startPos = horizontal ? event.clientX : event.clientY;
    const startSizes = this._sizes();
    if (startSizes.length < index + 2) return;

    this.onResizeStart.emit({ originalEvent: event, sizes: startSizes });

    const onMove = (e: PointerEvent) => {
      const delta =
        (((horizontal ? e.clientX : e.clientY) - startPos) / total) * 100;
      this._sizes.set(this.clampPair(index, startSizes, startSizes[index] + delta));
    };
    const stop = (e: PointerEvent) => {
      gutter.removeEventListener('pointermove', onMove);
      gutter.removeEventListener('pointerup', stop);
      gutter.removeEventListener('pointercancel', stop);
      this.onResizeEnd.emit({ originalEvent: e, sizes: this._sizes() });
      this.persistState();
    };

    gutter.setPointerCapture(event.pointerId);
    gutter.addEventListener('pointermove', onMove);
    gutter.addEventListener('pointerup', stop);
    gutter.addEventListener('pointercancel', stop);
  }

  onGutterKeyDown(event: KeyboardEvent, index: number): void {
    const horizontal = this.layout() !== 'vertical';
    const increaseKey = horizontal ? 'ArrowRight' : 'ArrowDown';
    const decreaseKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
    if (event.key !== increaseKey && event.key !== decreaseKey) return;

    const startSizes = this._sizes();
    if (startSizes.length < index + 2) return;

    event.preventDefault();
    this.onResizeStart.emit({ originalEvent: event, sizes: startSizes });

    const delta = event.key === increaseKey ? this.step() : -this.step();
    const updated = this.clampPair(index, startSizes, startSizes[index] + delta);
    this._sizes.set(updated);

    this.onResizeEnd.emit({ originalEvent: event, sizes: updated });
    this.persistState();
  }

  private clampPair(
    index: number,
    startSizes: number[],
    rawPrevSize: number,
  ): number[] {
    const pairTotal = startSizes[index] + startSizes[index + 1];
    const min = Math.min(this.minSizes()[index] ?? 5, pairTotal);
    const max =
      pairTotal - Math.min(this.minSizes()[index + 1] ?? 5, pairTotal);
    const prev = Math.min(Math.max(rawPrevSize, min), Math.max(max, min));
    const updated = [...startSizes];
    updated[index] = prev;
    updated[index + 1] = pairTotal - prev;
    return updated;
  }

  private getStorage(): Storage | undefined {
    if (!isPlatformBrowser(this.platformId)) return undefined;
    return this.stateStorage() === 'local'
      ? window.localStorage
      : window.sessionStorage;
  }

  private persistState(): void {
    const key = this.stateKey();
    if (!key) return;
    try {
      this.getStorage()?.setItem(key, JSON.stringify(this._sizes()));
    } catch {
      // storage unavailable (quota exceeded, private browsing, etc.)
    }
  }

  private restoreState(key: string): number[] | null {
    try {
      const raw = this.getStorage()?.getItem(key);
      return raw ? (JSON.parse(raw) as number[]) : null;
    } catch {
      return null;
    }
  }
}

@Component({
  selector: 'f-splitter-panel',
  host: { class: 'block flex-1 min-w-0 min-h-0 overflow-auto' },
  template: `<ng-content />`,
})
export class SplitterPanelComponent {}
