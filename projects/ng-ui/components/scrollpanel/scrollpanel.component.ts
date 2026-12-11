import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface ScrollPanelScrollEvent {
  originalEvent: Event;
  scrollTop: number;
  scrollLeft: number;
}

let nextScrollPanelId = 0;

@Component({
  selector: 'f-scrollpanel',
  host: { class: 'block' },
  styles: [
    `
      .f-scrollpanel-content {
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .f-scrollpanel-content::-webkit-scrollbar {
        display: none;
      }
      .f-scrollpanel-bar {
        position: absolute;
        background: var(--f-content-border-color);
        border-radius: 999px;
        opacity: 0;
        transition:
          opacity var(--f-transition-duration),
          background-color var(--f-transition-duration);
      }
      .f-scrollpanel-wrapper:hover .f-scrollpanel-bar,
      .f-scrollpanel-bar:focus-visible,
      .f-scrollpanel-bar-dragging {
        opacity: 1;
      }
      .f-scrollpanel-bar:hover,
      .f-scrollpanel-bar-dragging {
        background: var(--f-primary-color);
      }
      .f-scrollpanel-bar-hidden {
        display: none;
      }
      .f-scrollpanel-bar-x {
        left: 0;
        bottom: 2px;
        height: 8px;
        cursor: pointer;
        outline: none;
      }
      .f-scrollpanel-bar-y {
        top: 0;
        right: 2px;
        width: 8px;
        cursor: pointer;
        outline: none;
      }
    `,
  ],
  template: `
    <div class="f-scrollpanel-wrapper relative" [class]="styleClass()" [style]="style()">
      <div
        #content
        [id]="contentId"
        class="f-scrollpanel-content overflow-auto"
        [style.max-height]="maxHeight()"
        [style.max-width]="maxWidth()"
        (scroll)="onContentScroll($event)"
        (mouseenter)="updateBars()"
      >
        <ng-content />
      </div>
      <div
        #barX
        class="f-scrollpanel-bar f-scrollpanel-bar-x"
        role="scrollbar"
        tabindex="0"
        aria-orientation="horizontal"
        [attr.aria-valuenow]="scrollLeftPercent()"
        [attr.aria-controls]="contentId"
        [class.f-scrollpanel-bar-hidden]="xBarHidden()"
        [class.f-scrollpanel-bar-dragging]="draggingAxis() === 'x'"
        [style.width.%]="xBarSize()"
        [style.left.%]="xBarPos()"
        (pointerdown)="onBarPointerDown($event, 'x')"
        (keydown)="onBarKeyDown($event, 'x')"
      ></div>
      <div
        #barY
        class="f-scrollpanel-bar f-scrollpanel-bar-y"
        role="scrollbar"
        tabindex="0"
        aria-orientation="vertical"
        [attr.aria-valuenow]="scrollTopPercent()"
        [attr.aria-controls]="contentId"
        [class.f-scrollpanel-bar-hidden]="yBarHidden()"
        [class.f-scrollpanel-bar-dragging]="draggingAxis() === 'y'"
        [style.height.%]="yBarSize()"
        [style.top.%]="yBarPos()"
        (pointerdown)="onBarPointerDown($event, 'y')"
        (keydown)="onBarKeyDown($event, 'y')"
      ></div>
    </div>
  `,
})
export class ScrollPanelComponent implements AfterViewInit {
  readonly maxHeight = input<string>('100%');
  readonly maxWidth = input<string>('100%');
  readonly step = input<number>(5);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onScroll = output<ScrollPanelScrollEvent>();
  readonly onScrollXChange = output<number>();
  readonly onScrollYChange = output<number>();

  readonly contentId = `f-scrollpanel-${nextScrollPanelId++}-content`;

  private readonly contentRef = viewChild<ElementRef<HTMLElement>>('content');
  private readonly destroyRef = inject(DestroyRef);
  private resizeObserver: ResizeObserver | null = null;

  private readonly draggingAxisSignal = signal<'x' | 'y' | null>(null);
  readonly draggingAxis = this.draggingAxisSignal.asReadonly();

  private readonly _scrollTop = signal(0);
  private readonly _scrollLeft = signal(0);
  private readonly _metrics = signal({
    scrollWidth: 0,
    scrollHeight: 0,
    clientWidth: 0,
    clientHeight: 0,
  });

  private readonly xRatio = computed(() => {
    const m = this._metrics();
    return m.scrollWidth > 0 ? m.clientWidth / m.scrollWidth : 1;
  });
  private readonly yRatio = computed(() => {
    const m = this._metrics();
    return m.scrollHeight > 0 ? m.clientHeight / m.scrollHeight : 1;
  });

  readonly xBarHidden = computed(() => this.xRatio() >= 1);
  readonly yBarHidden = computed(() => this.yRatio() >= 1);
  readonly xBarSize = computed(() => Math.max(this.xRatio() * 100, 10));
  readonly yBarSize = computed(() => Math.max(this.yRatio() * 100, 10));

  readonly xBarPos = computed(() => {
    const m = this._metrics();
    const track = m.scrollWidth - m.clientWidth;
    return track > 0 ? (this._scrollLeft() / track) * (100 - this.xBarSize()) : 0;
  });
  readonly yBarPos = computed(() => {
    const m = this._metrics();
    const track = m.scrollHeight - m.clientHeight;
    return track > 0 ? (this._scrollTop() / track) * (100 - this.yBarSize()) : 0;
  });

  readonly scrollLeftPercent = computed(() => {
    const m = this._metrics();
    const track = m.scrollWidth - m.clientWidth;
    return track > 0 ? Math.round((this._scrollLeft() / track) * 100) : 0;
  });
  readonly scrollTopPercent = computed(() => {
    const m = this._metrics();
    const track = m.scrollHeight - m.clientHeight;
    return track > 0 ? Math.round((this._scrollTop() / track) * 100) : 0;
  });

  ngAfterViewInit(): void {
    this.updateBars();

    const el = this.contentRef()?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') return;

    this.resizeObserver = new ResizeObserver(() => this.updateBars());
    this.resizeObserver.observe(el);
    this.destroyRef.onDestroy(() => this.resizeObserver?.disconnect());
  }

  updateBars(): void {
    const el = this.contentRef()?.nativeElement;
    if (!el) return;
    this._metrics.set({
      scrollWidth: el.scrollWidth,
      scrollHeight: el.scrollHeight,
      clientWidth: el.clientWidth,
      clientHeight: el.clientHeight,
    });
  }

  scrollTop(value: number): void {
    const el = this.contentRef()?.nativeElement;
    if (!el) return;
    const max = Math.max(el.scrollHeight - el.clientHeight, 0);
    el.scrollTop = Math.min(Math.max(value, 0), max);
  }

  scrollLeft(value: number): void {
    const el = this.contentRef()?.nativeElement;
    if (!el) return;
    const max = Math.max(el.scrollWidth - el.clientWidth, 0);
    el.scrollLeft = Math.min(Math.max(value, 0), max);
  }

  onContentScroll(event: Event): void {
    const el = event.target as HTMLElement;
    const scrollLeft = el.scrollLeft;
    const scrollTop = el.scrollTop;

    if (scrollLeft !== this._scrollLeft()) {
      this._scrollLeft.set(scrollLeft);
      this.onScrollXChange.emit(scrollLeft);
    }
    if (scrollTop !== this._scrollTop()) {
      this._scrollTop.set(scrollTop);
      this.onScrollYChange.emit(scrollTop);
    }

    this.updateBars();
    this.onScroll.emit({ originalEvent: event, scrollTop, scrollLeft });
  }

  onBarPointerDown(event: PointerEvent, axis: 'x' | 'y'): void {
    event.preventDefault();
    const bar = event.currentTarget as HTMLElement;
    const content = this.contentRef()?.nativeElement;
    if (!content) return;

    const startPos = axis === 'x' ? event.clientX : event.clientY;
    const startScroll = axis === 'x' ? content.scrollLeft : content.scrollTop;
    const ratio = axis === 'x' ? this.xRatio() : this.yRatio();

    this.draggingAxisSignal.set(axis);

    const onMove = (e: PointerEvent) => {
      const delta = ((axis === 'x' ? e.clientX : e.clientY) - startPos) / (ratio || 1);
      if (axis === 'x') content.scrollLeft = startScroll + delta;
      else content.scrollTop = startScroll + delta;
    };
    const stop = () => {
      bar.removeEventListener('pointermove', onMove);
      bar.removeEventListener('pointerup', stop);
      bar.removeEventListener('pointercancel', stop);
      this.draggingAxisSignal.set(null);
    };

    bar.setPointerCapture(event.pointerId);
    bar.addEventListener('pointermove', onMove);
    bar.addEventListener('pointerup', stop);
    bar.addEventListener('pointercancel', stop);
  }

  onBarKeyDown(event: KeyboardEvent, axis: 'x' | 'y'): void {
    const content = this.contentRef()?.nativeElement;
    if (!content) return;

    let handled = true;
    if (axis === 'y') {
      if (event.key === 'ArrowDown') content.scrollTop += this.step();
      else if (event.key === 'ArrowUp') content.scrollTop -= this.step();
      else handled = false;
    } else {
      if (event.key === 'ArrowRight') content.scrollLeft += this.step();
      else if (event.key === 'ArrowLeft') content.scrollLeft -= this.step();
      else handled = false;
    }

    if (handled) event.preventDefault();
  }
}
