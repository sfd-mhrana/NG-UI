import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { DialogComponent } from '../dialog/dialog.component';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export interface GalleriaItem {
  itemImageSrc: string;
  thumbnailImageSrc?: string;
  alt?: string;
}

export type GalleriaThumbnailsPosition = 'bottom' | 'top' | 'left' | 'right';

@Component({
  selector: 'f-galleria',
  imports: [UiIconComponent, NgTemplateOutlet, DialogComponent],
  host: { '[class]': 'hostClass()' },
  template: `
    @if (value().length) {
      @if (fullScreen()) {
        @if (visible()) {
          <f-dialog
            [(visible)]="visible"
            [modal]="true"
            [closable]="true"
            styleClass="!w-[95vw] !max-w-[95vw] !h-[90vh] bg-black"
          >
            <ng-container [ngTemplateOutlet]="contentTpl" />
          </f-dialog>
        }
      } @else {
        <ng-container [ngTemplateOutlet]="contentTpl" />
      }
    }

    <ng-template #contentTpl>
      <div
        role="region"
        aria-roledescription="carousel"
        tabindex="0"
        (keydown)="onKeydown($event)"
      >
        <div class="flex gap-2" [class]="containerFlexClass()">
          <div
            class="relative bg-black/90 rounded-lg overflow-hidden flex-1 min-w-0"
            [style.height]="height()"
          >
            @if (itemTpl()) {
              <ng-container
                [ngTemplateOutlet]="itemTpl()!"
                [ngTemplateOutletContext]="{ $implicit: activeItem() }"
              />
            } @else if (activeItem()) {
              <img
                [src]="activeItem()!.itemImageSrc"
                [alt]="activeItem()!.alt ?? ''"
                class="w-full h-full object-contain"
              />
            }

            @if (showItemNavigators() && value().length > 1) {
              <button
                type="button"
                aria-label="Previous"
                class="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default disabled:opacity-40 disabled:pointer-events-none"
                [disabled]="isBackwardDisabled()"
                (click)="prev()"
              >
                <ui-icon name="chevron-left" class="text-sm"></ui-icon>
              </button>
              <button
                type="button"
                aria-label="Next"
                class="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default disabled:opacity-40 disabled:pointer-events-none"
                [disabled]="isForwardDisabled()"
                (click)="next()"
              >
                <ui-icon name="chevron-right" class="text-sm"></ui-icon>
              </button>
            }

            @if (showIndicators() && value().length > 1) {
              <div
                class="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5"
              >
                @for (i of indices(); track i) {
                  <button
                    type="button"
                    [attr.aria-label]="'Page ' + (i + 1)"
                    [attr.aria-selected]="i === activeIndex()"
                    class="w-2 h-2 rounded-full transition-colors cursor-pointer"
                    [class]="i === activeIndex() ? 'bg-white' : 'bg-white/40'"
                    (click)="setIndex(i)"
                  ></button>
                }
              </div>
            }

            @if (captionTpl() && activeItem()) {
              <div
                class="absolute bottom-0 left-0 right-0 bg-black/60 text-white p-3"
              >
                <ng-container
                  [ngTemplateOutlet]="captionTpl()!"
                  [ngTemplateOutletContext]="{ $implicit: activeItem() }"
                />
              </div>
            }
          </div>

          @if (showThumbnails() && value().length > 1) {
            <div
              class="flex items-center gap-2 justify-between"
              [class.flex-col]="isThumbVertical()"
            >
              @if (showThumbnailNavigators()) {
                <button
                  type="button"
                  aria-label="Previous thumbnails"
                  class="w-7 h-7 shrink-0 flex items-center justify-center rounded-full border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) cursor-pointer transition-colors"
                  (click)="scrollThumbnails(-1)"
                >
                  <ui-icon
                    [name]="isThumbVertical() ? 'chevron-up' : 'chevron-left'"
                    class="text-xs"
                  ></ui-icon>
                </button>
              }

              <div
                #thumbStrip
                class="flex gap-2 overflow-auto py-1 scroll-smooth"
                [class.flex-col]="isThumbVertical()"
                [style.max-height]="isThumbVertical() ? height() : null"
              >
                @for (item of value(); track $index) {
                  <button
                    type="button"
                    class="shrink-0 rounded-md overflow-hidden border-2 transition-colors cursor-pointer"
                    [style.width]="
                      isThumbVertical()
                        ? '4rem'
                        : 'calc(' + 100 / numVisible() + '% - 0.5rem)'
                    "
                    style="height: 4rem;"
                    [class]="
                      $index === activeIndex()
                        ? 'border-primary'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    "
                    [attr.aria-current]="
                      $index === activeIndex() ? 'true' : null
                    "
                    (click)="setIndex($index)"
                  >
                    @if (thumbnailTpl()) {
                      <ng-container
                        [ngTemplateOutlet]="thumbnailTpl()!"
                        [ngTemplateOutletContext]="{ $implicit: item }"
                      />
                    } @else {
                      <img
                        [src]="item.thumbnailImageSrc ?? item.itemImageSrc"
                        [alt]="item.alt ?? ''"
                        class="w-full h-full object-cover"
                      />
                    }
                  </button>
                }
              </div>

              @if (showThumbnailNavigators()) {
                <button
                  type="button"
                  aria-label="Next thumbnails"
                  class="w-7 h-7 shrink-0 flex items-center justify-center rounded-full border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) cursor-pointer transition-colors"
                  (click)="scrollThumbnails(1)"
                >
                  <ui-icon
                    [name]="
                      isThumbVertical() ? 'chevron-down' : 'chevron-right'
                    "
                    class="text-xs"
                  ></ui-icon>
                </button>
              }
            </div>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class GalleriaComponent {
  readonly value = input<GalleriaItem[]>([]);
  readonly numVisible = input<number>(5);
  readonly circular = input(false, { transform: booleanAttribute });
  readonly autoPlay = input(false, { transform: booleanAttribute });
  readonly transitionInterval = input<number>(4000);
  readonly fullScreen = input(false, { transform: booleanAttribute });
  readonly showThumbnails = input(true, { transform: booleanAttribute });
  readonly showThumbnailNavigators = input(true, {
    transform: booleanAttribute,
  });
  readonly showItemNavigators = input(true, { transform: booleanAttribute });
  readonly showIndicators = input(false, { transform: booleanAttribute });
  readonly thumbnailsPosition = input<GalleriaThumbnailsPosition>('bottom');
  readonly height = input<string>('24rem');
  readonly styleClass = input<string>('');

  readonly visible = model<boolean>(false);
  readonly activeIndex = model<number>(0);

  readonly hostClass = computed(() =>
    `block w-full ${this.styleClass()}`.trim(),
  );
  readonly isThumbVertical = computed(
    () =>
      this.thumbnailsPosition() === 'left' ||
      this.thumbnailsPosition() === 'right',
  );
  readonly containerFlexClass = computed(() => {
    if (this.isThumbVertical())
      return this.thumbnailsPosition() === 'left'
        ? 'flex-row'
        : 'flex-row-reverse';
    return this.thumbnailsPosition() === 'top'
      ? 'flex-col-reverse'
      : 'flex-col';
  });

  readonly activeItem = computed<GalleriaItem | null>(
    () => this.value()[this.activeIndex()] ?? null,
  );
  readonly indices = computed(() =>
    Array.from({ length: this.value().length }, (_, i) => i),
  );

  readonly isForwardDisabled = computed(
    () =>
      this.value().length === 0 ||
      (!this.circular() && this.activeIndex() >= this.value().length - 1),
  );
  readonly isBackwardDisabled = computed(
    () =>
      this.value().length === 0 ||
      (!this.circular() && this.activeIndex() <= 0),
  );

  private readonly fTemplates = contentChildren(FTemplateDirective);
  readonly itemTpl = computed(
    () =>
      this.fTemplates().find((t) => t.fTemplate() === 'item')?.templateRef ??
      null,
  );
  readonly thumbnailTpl = computed(
    () =>
      this.fTemplates().find((t) => t.fTemplate() === 'thumbnail')
        ?.templateRef ?? null,
  );
  readonly captionTpl = computed(
    () =>
      this.fTemplates().find((t) => t.fTemplate() === 'caption')?.templateRef ??
      null,
  );

  private readonly thumbStrip =
    viewChild<ElementRef<HTMLDivElement>>('thumbStrip');

  private readonly destroyRef = inject(DestroyRef);
  private autoplayTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.stopAutoplay());

    effect(() => {
      this.autoPlay();
      this.transitionInterval();
      this.startAutoplay();
    });

    effect(() => {
      const index = this.activeIndex();
      const strip = this.thumbStrip()?.nativeElement;
      if (!strip) return;
      const active = strip.children.item(index) as HTMLElement | null;
      active?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    });
  }

  protected setIndex(i: number): void {
    if (i === this.activeIndex()) return;
    this.activeIndex.set(i);
  }

  next(): void {
    const len = this.value().length;
    if (len === 0) return;
    const cur = this.activeIndex();
    if (cur < len - 1) this.setIndex(cur + 1);
    else if (this.circular()) this.setIndex(0);
  }

  prev(): void {
    const len = this.value().length;
    if (len === 0) return;
    const cur = this.activeIndex();
    if (cur > 0) this.setIndex(cur - 1);
    else if (this.circular()) this.setIndex(len - 1);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.prev();
    }
  }

  scrollThumbnails(dir: number): void {
    const strip = this.thumbStrip()?.nativeElement;
    if (!strip) return;
    if (this.isThumbVertical()) {
      strip.scrollBy({ top: dir * strip.clientHeight, behavior: 'smooth' });
    } else {
      strip.scrollBy({ left: dir * strip.clientWidth, behavior: 'smooth' });
    }
  }

  private startAutoplay(): void {
    this.stopAutoplay();
    if (this.autoPlay() && this.value().length > 1) {
      this.autoplayTimer = setInterval(
        () => this.next(),
        this.transitionInterval(),
      );
    }
  }

  private stopAutoplay(): void {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = null;
    }
  }
}
