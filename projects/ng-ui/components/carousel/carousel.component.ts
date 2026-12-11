import { booleanAttribute, Component, computed, contentChild, contentChildren, DestroyRef, effect, inject, input, model, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export interface CarouselResponsiveOptions {
  breakpoint: string;
  numVisible: number;
  numScroll: number;
}

export type CarouselOrientation = 'horizontal' | 'vertical';

@Component({
  selector: 'f-carousel',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: {
    '[class]': 'hostClass()',
    role: 'region',
    'aria-roledescription': 'carousel',
    tabindex: '0',
    '(keydown)': 'onKeydown($event)',
  },
  template: `
    @if (headerTpl()) {
      <div class="mb-2">
        <ng-container [ngTemplateOutlet]="headerTpl()" />
      </div>
    }

    <div class="flex items-center gap-2" [class.flex-col]="isVertical()">
      @if (showNavigators()) {
        <button type="button"
          aria-label="Previous"
          class="w-8 h-8 shrink-0 flex items-center justify-center rounded-full border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) cursor-pointer disabled:cursor-default disabled:opacity-40 disabled:pointer-events-none transition-colors"
          [disabled]="isBackwardDisabled()"
          (click)="prev()"
        ><ui-icon [name]="isVertical() ? 'chevron-up' : 'chevron-left'" class="text-sm"></ui-icon></button>
      }

      <div
        class="flex-1 overflow-hidden"
        [style.height]="isVertical() ? verticalViewPortHeight() : null"
        [attr.aria-live]="autoplayInterval() > 0 ? 'polite' : 'off'"
        (touchstart)="onTouchStart($event)"
        (touchmove)="onTouchMove($event)"
        (touchend)="onTouchEnd($event)"
      >
        <div
          class="flex transition-transform duration-300 ease-out"
          [class.flex-col]="isVertical()"
          [class.h-full]="isVertical()"
          [style.transform]="isVertical() ? 'translateY(-' + translatePercent() + '%)' : 'translateX(-' + translatePercent() + '%)'"
        >
          @for (item of value(); track $index) {
            <div
              class="shrink-0"
              [style.width]="isVertical() ? '100%' : itemWidthPercent() + '%'"
              [style.height]="isVertical() ? itemWidthPercent() + '%' : null"
              role="group"
              [attr.aria-label]="'Slide ' + ($index + 1) + ' of ' + value().length"
              [attr.aria-hidden]="!isItemActive($index)"
            >
              <ng-container [ngTemplateOutlet]="itemTpl() ?? null" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          }
        </div>
      </div>

      @if (showNavigators()) {
        <button type="button"
          aria-label="Next"
          class="w-8 h-8 shrink-0 flex items-center justify-center rounded-full border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) cursor-pointer disabled:cursor-default disabled:opacity-40 disabled:pointer-events-none transition-colors"
          [disabled]="isForwardDisabled()"
          (click)="next()"
        ><ui-icon [name]="isVertical() ? 'chevron-down' : 'chevron-right'" class="text-sm"></ui-icon></button>
      }
    </div>

    @if (showIndicators()) {
      <ul class="flex justify-center gap-1.5 mt-3 list-none p-0 m-0" role="tablist" (keydown)="onIndicatorKeydown($event)">
        @for (i of pageIndices(); track i) {
          <li role="presentation">
            <button type="button"
              role="tab"
              [attr.aria-label]="'Page ' + (i + 1)"
              [attr.aria-selected]="i === page()"
              [tabindex]="i === page() ? 0 : -1"
              class="w-2 h-2 rounded-full transition-colors cursor-pointer"
              [class]="i === page() ? 'bg-primary' : 'bg-(--f-content-border-color)'"
              (click)="setPage(i)"
            ></button>
          </li>
        }
      </ul>
    }

    @if (footerTpl()) {
      <div class="mt-2">
        <ng-container [ngTemplateOutlet]="footerTpl()" />
      </div>
    }
  `,
})
export class CarouselComponent<T = unknown> {
  readonly value = input<T[]>([]);
  readonly numVisible = input<number>(1);
  readonly numScroll = input<number>(1);
  readonly responsiveOptions = input<CarouselResponsiveOptions[] | null>(null);
  readonly orientation = input<CarouselOrientation>('horizontal');
  readonly verticalViewPortHeight = input<string>('300px');
  readonly showIndicators = input(true, { transform: booleanAttribute });
  readonly showNavigators = input(true, { transform: booleanAttribute });
  readonly circular = input(false, { transform: booleanAttribute });
  readonly autoplayInterval = input<number>(0);
  readonly styleClass = input<string>('');

  readonly page = model<number>(0);
  readonly onPage = output<number>();

  readonly hostClass = computed(() => `block w-full relative ${this.styleClass()}`.trim());
  readonly isVertical = computed(() => this.orientation() === 'vertical');

  private readonly itemTplDefault = contentChild(TemplateRef);
  private readonly fTemplates = contentChildren(FTemplateDirective);
  readonly headerTpl = computed(() => this.fTemplates().find(t => t.fTemplate() === 'header')?.templateRef ?? null);
  readonly footerTpl = computed(() => this.fTemplates().find(t => t.fTemplate() === 'footer')?.templateRef ?? null);
  readonly itemTpl = computed(() => this.fTemplates().find(t => t.fTemplate() === 'item')?.templateRef ?? this.itemTplDefault() ?? null);

  private readonly destroyRef = inject(DestroyRef);
  private autoplayTimer: ReturnType<typeof setInterval> | null = null;
  private touchStartX = 0;
  private touchStartY = 0;

  private readonly _windowWidth = signal(typeof window !== 'undefined' ? window.innerWidth : Number.POSITIVE_INFINITY);

  readonly effectiveOptions = computed(() => {
    const opts = this.responsiveOptions();
    if (!opts?.length) return { numVisible: this.numVisible(), numScroll: this.numScroll() };
    const width = this._windowWidth();
    const sorted = [...opts].sort((a, b) => parseInt(a.breakpoint, 10) - parseInt(b.breakpoint, 10));
    const match = sorted.find(o => width <= parseInt(o.breakpoint, 10));
    return match ? { numVisible: match.numVisible, numScroll: match.numScroll } : { numVisible: this.numVisible(), numScroll: this.numScroll() };
  });

  readonly itemWidthPercent = computed(() => 100 / Math.max(1, this.effectiveOptions().numVisible));
  readonly maxOffset = computed(() => Math.max(0, this.value().length - this.effectiveOptions().numVisible));
  readonly offset = computed(() => Math.min(this.page() * this.effectiveOptions().numScroll, this.maxOffset()));
  readonly translatePercent = computed(() => this.offset() * this.itemWidthPercent());

  readonly pageCount = computed(() => {
    const { numVisible, numScroll } = this.effectiveOptions();
    const len = this.value().length;
    if (len <= numVisible) return 1;
    return Math.max(1, Math.ceil((len - numVisible) / numScroll) + 1);
  });
  readonly pageIndices = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i));

  readonly isForwardDisabled = computed(() => this.value().length === 0 || (!this.circular() && this.page() >= this.pageCount() - 1));
  readonly isBackwardDisabled = computed(() => this.value().length === 0 || (!this.circular() && this.page() <= 0));

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAutoplay());

    effect(() => {
      this.autoplayInterval();
      this.startAutoplay();
    });

    effect(() => {
      const count = this.pageCount();
      if (this.page() > count - 1) this.page.set(Math.max(0, count - 1));
    });

    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed())
        .subscribe(() => this._windowWidth.set(window.innerWidth));
    }
  }

  isItemActive(index: number): boolean {
    const { numVisible } = this.effectiveOptions();
    const start = this.offset();
    return index >= start && index < start + numVisible;
  }

  protected setPage(p: number): void {
    const clamped = Math.max(0, Math.min(p, this.pageCount() - 1));
    if (clamped === this.page()) return;
    this.page.set(clamped);
    this.onPage.emit(clamped);
  }

  prev(): void {
    const count = this.pageCount();
    const cur = this.page();
    if (cur > 0) this.setPage(cur - 1);
    else if (this.circular()) this.setPage(count - 1);
  }

  next(): void {
    const count = this.pageCount();
    const cur = this.page();
    if (cur < count - 1) this.setPage(cur + 1);
    else if (this.circular()) this.setPage(0);
  }

  onKeydown(event: KeyboardEvent): void {
    const forwardKey = this.isVertical() ? 'ArrowDown' : 'ArrowRight';
    const backwardKey = this.isVertical() ? 'ArrowUp' : 'ArrowLeft';
    if (event.key === forwardKey) {
      event.preventDefault();
      this.next();
    } else if (event.key === backwardKey) {
      event.preventDefault();
      this.prev();
    }
  }

  onIndicatorKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const target = event.target as HTMLElement;
    const li = target.closest('li');
    const sibling = event.key === 'ArrowRight' ? li?.nextElementSibling : li?.previousElementSibling;
    const button = sibling?.querySelector<HTMLButtonElement>('button');
    if (!button || !li?.parentElement) return;
    const index = Array.from(li.parentElement.children).indexOf(sibling as Element);
    this.setPage(index);
    button.focus();
  }

  onTouchStart(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!touch) return;
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  }

  onTouchMove(event: TouchEvent): void {
    if (event.cancelable) event.preventDefault();
  }

  onTouchEnd(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    if (!touch) return;
    const diff = this.isVertical() ? touch.clientY - this.touchStartY : touch.clientX - this.touchStartX;
    if (Math.abs(diff) > 20) {
      if (diff < 0) this.next();
      else this.prev();
    }
  }

  private startAutoplay(): void {
    this.stopAutoplay();
    const interval = this.autoplayInterval();
    if (interval > 0) {
      this.autoplayTimer = setInterval(() => this.next(), interval);
    }
  }

  private stopAutoplay(): void {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = null;
    }
  }
}
