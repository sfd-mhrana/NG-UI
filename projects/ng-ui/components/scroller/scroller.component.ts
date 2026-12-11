import {
  AfterViewInit,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';

export interface ScrollerLazyLoadEvent {
  first: number;
  last: number;
}

@Component({
  selector: 'f-scroller',
  imports: [NgTemplateOutlet, UiIconComponent],
  host: { class: 'block' },
  template: `
    <div
      #viewport
      class="overflow-auto"
      [class]="styleClass()"
      [style]="viewportStyle()"
      (scroll)="onScroll($event)"
    >
      <div [style]="contentStyle()">
        @for (item of visibleItems(); track trackItem($index, item)) {
          <div [style]="itemStyle($index)">
            <ng-container [ngTemplateOutlet]="itemTpl() ?? null" [ngTemplateOutletContext]="{ $implicit: item, index: startIndex() + $index }" />
          </div>
        }
      </div>
      @if (loading()) {
        @if (loaderTpl()) {
          <ng-container [ngTemplateOutlet]="loaderTpl() ?? null" />
        } @else {
          <div class="flex items-center justify-center py-3">
            <ui-icon name="spinner" [spin]="true" class="text-(--f-text-muted-color)"></ui-icon>
          </div>
        }
      }
    </div>
  `,
})
export class ScrollerComponent<T = unknown> implements AfterViewInit, OnDestroy {
  readonly items = input<T[]>([]);
  readonly itemSize = input<number>(40);
  readonly scrollHeight = input<string>('20rem');
  readonly scrollWidth = input<string>('100%');
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly lazy = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly trackBy = input<((index: number, item: T) => unknown) | undefined>(undefined);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onLazyLoad = output<ScrollerLazyLoadEvent>();
  readonly onScrollIndexChange = output<ScrollerLazyLoadEvent>();

  readonly itemTpl = contentChild(TemplateRef);
  readonly loaderTpl = contentChild<TemplateRef<unknown>>('loader');

  private readonly viewportRef = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly destroyRef = inject(DestroyRef);
  private resizeObserver: ResizeObserver | null = null;

  private readonly scrollPos = signal(0);
  private readonly viewportExtent = signal(320);

  readonly totalSize = computed(() => this.items().length * this.itemSize());

  readonly startIndex = computed(() =>
    Math.max(0, Math.floor(this.scrollPos() / this.itemSize()) - 3),
  );

  private readonly endIndex = computed(() =>
    Math.min(
      this.items().length,
      Math.ceil((this.scrollPos() + this.viewportExtent()) / this.itemSize()) + 3,
    ),
  );

  readonly visibleItems = computed(() => this.items().slice(this.startIndex(), this.endIndex()));

  readonly viewportStyle = computed<Record<string, string>>(() => ({
    height: this.scrollHeight(),
    ...(this.orientation() === 'horizontal' ? { width: this.scrollWidth() } : {}),
    ...(this.style() ?? {}),
  }));

  readonly contentStyle = computed<Record<string, string>>(() =>
    this.orientation() === 'horizontal'
      ? { position: 'relative', height: '100%', width: `${this.totalSize()}px` }
      : { position: 'relative', width: '100%', height: `${this.totalSize()}px` },
  );

  constructor() {
    effect(() => {
      if (!this.lazy()) return;
      const last = this.endIndex();
      const total = this.items().length;
      if (total > 0 && last >= total) {
        const first = this.startIndex();
        untracked(() => this.onLazyLoad.emit({ first, last }));
      }
    });
  }

  itemStyle(relativeIndex: number): Record<string, string> {
    const offset = `${this.offsetFor(relativeIndex)}px`;
    const size = `${this.itemSize()}px`;
    return this.orientation() === 'horizontal'
      ? { position: 'absolute', top: '0', bottom: '0', left: offset, width: size }
      : { position: 'absolute', left: '0', right: '0', top: offset, height: size };
  }

  offsetFor(relativeIndex: number): number {
    return (this.startIndex() + relativeIndex) * this.itemSize();
  }

  trackItem(relativeIndex: number, item: T): unknown {
    const fn = this.trackBy();
    return fn ? fn(this.startIndex() + relativeIndex, item) : relativeIndex;
  }

  onScroll(e: Event): void {
    const el = e.target as HTMLElement;
    const horizontal = this.orientation() === 'horizontal';
    const prevStart = this.startIndex();
    const prevEnd = this.endIndex();

    this.scrollPos.set(horizontal ? el.scrollLeft : el.scrollTop);
    this.viewportExtent.set(horizontal ? el.clientWidth : el.clientHeight);

    if (this.startIndex() !== prevStart || this.endIndex() !== prevEnd) {
      this.onScrollIndexChange.emit({ first: this.startIndex(), last: this.endIndex() });
    }
  }

  scrollToIndex(index: number, behavior: ScrollBehavior = 'auto'): void {
    const el = this.viewportRef()?.nativeElement;
    if (!el) return;
    const pos = Math.max(index, 0) * this.itemSize();
    if (this.orientation() === 'horizontal') el.scrollTo({ left: pos, behavior });
    else el.scrollTo({ top: pos, behavior });
  }

  ngAfterViewInit(): void {
    const el = this.viewportRef()?.nativeElement;
    if (!el) return;
    this.viewportExtent.set(
      this.orientation() === 'horizontal' ? el.clientWidth : el.clientHeight,
    );

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() =>
        this.viewportExtent.set(
          this.orientation() === 'horizontal' ? el.clientWidth : el.clientHeight,
        ),
      );
      this.resizeObserver.observe(el);
      this.destroyRef.onDestroy(() => this.resizeObserver?.disconnect());
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }
}
