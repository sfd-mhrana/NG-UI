import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { OverlayStackService } from '../../services/overlay-stack.service';

export type DrawerPosition = 'left' | 'right' | 'top' | 'bottom' | 'full';

const CLOSE_ANIMATION_MS = 200;
const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'f-drawer',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: { class: 'block', '(document:keydown.escape)': 'onEscape()' },
  styles: [
    `
      @keyframes slide-from-right {
        from {
          transform: translateX(100%);
        }
        to {
          transform: translateX(0);
        }
      }
      @keyframes slide-from-left {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(0);
        }
      }
      @keyframes slide-from-top {
        from {
          transform: translateY(-100%);
        }
        to {
          transform: translateY(0);
        }
      }
      @keyframes slide-from-bottom {
        from {
          transform: translateY(100%);
        }
        to {
          transform: translateY(0);
        }
      }
      @keyframes backdrop-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes backdrop-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      .drawer-right {
        animation: slide-from-right 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .drawer-left {
        animation: slide-from-left 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .drawer-top {
        animation: slide-from-top 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .drawer-bottom {
        animation: slide-from-bottom 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .drawer-right.closing {
        animation: slide-from-right ${CLOSE_ANIMATION_MS}ms
          cubic-bezier(0.4, 0, 1, 1) reverse forwards;
      }
      .drawer-left.closing {
        animation: slide-from-left ${CLOSE_ANIMATION_MS}ms
          cubic-bezier(0.4, 0, 1, 1) reverse forwards;
      }
      .drawer-top.closing {
        animation: slide-from-top ${CLOSE_ANIMATION_MS}ms
          cubic-bezier(0.4, 0, 1, 1) reverse forwards;
      }
      .drawer-bottom.closing {
        animation: slide-from-bottom ${CLOSE_ANIMATION_MS}ms
          cubic-bezier(0.4, 0, 1, 1) reverse forwards;
      }
      .drawer-backdrop {
        animation: backdrop-in 0.15s ease-out;
      }
      .drawer-backdrop.closing {
        animation: backdrop-out ${CLOSE_ANIMATION_MS}ms ease-in forwards;
      }
    `,
  ],
  template: `
    @if (rendered()) {
      <div
        class="fixed inset-0 flex"
        [style.z-index]="zIndex()"
        [class.pointer-events-none]="!modal()"
      >
        @if (modal()) {
          <div
            class="drawer-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            [class.closing]="closing()"
            (click)="dismissable() && close()"
          ></div>
        }
        <div
          #panel
          [class]="panelClass()"
          [class.closing]="closing()"
          [style]="style()"
          role="complementary"
          [attr.aria-modal]="modal() ? 'true' : null"
          [attr.aria-labelledby]="header() ? headerId : null"
          (keydown.tab)="onTab($event)"
          (keydown.shift.tab)="onShiftTab($event)"
        >
          <div
            class="flex items-center justify-between px-6 py-4 border-b border-(--f-content-border-color) shrink-0"
          >
            @if (resolvedHeader()) {
              <ng-container [ngTemplateOutlet]="resolvedHeader()" />
            } @else {
              <h2
                [id]="headerId"
                class="text-base font-semibold text-(--f-text-color) tracking-tight"
              >
                {{ header() }}
              </h2>
            }
            @if (closable()) {
              <button
                type="button"
                aria-label="Close"
                class="w-7 h-7 flex items-center justify-center rounded-lg text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-hover-background) transition-all duration-[var(--f-transition-duration)] cursor-pointer focus:outline-none focus-visible:ring-focus"
                (click)="close()"
              >
                <ui-icon name="times" class="text-xs"></ui-icon>
              </button>
            }
          </div>
          <div class="p-6 flex-1 overflow-y-auto pointer-events-auto">
            @if (resolvedContent()) {
              <ng-container [ngTemplateOutlet]="resolvedContent()" />
            }
            <ng-content />
          </div>
          @if (resolvedFooter()) {
            <div
              class="px-6 py-4 border-t border-(--f-content-border-color) shrink-0"
            >
              <ng-container [ngTemplateOutlet]="resolvedFooter()" />
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class DrawerComponent {
  private static idCounter = 0;
  private readonly _overlayStack = inject(OverlayStackService);
  protected readonly headerId = `f-drawer-header-${++DrawerComponent.idCounter}`;

  readonly header = input<string>('');
  readonly visible = model<boolean>(false);
  readonly position = input<DrawerPosition>('right');
  readonly fullScreen = input(false, { transform: booleanAttribute });
  readonly modal = input(true, { transform: booleanAttribute });
  readonly closable = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly dismissable = input(true, { transform: booleanAttribute });
  readonly blockScroll = input(false, { transform: booleanAttribute });
  readonly returnFocusOnClose = input(true, { transform: booleanAttribute });
  readonly style = input<Record<string, string> | null>(null);
  readonly styleClass = input<string>('');

  readonly onShow = output<void>();
  readonly onHide = output<void>();

  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly contentRef = contentChild<TemplateRef<unknown>>('content');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly resolvedHeader = computed<TemplateRef<unknown> | null>(() => {
    if (this.headerRef()) return this.headerRef() ?? null;
    const tpl = this.fTemplates().find((t) => t.fTemplate() === 'header');
    return tpl?.templateRef ?? null;
  });

  readonly resolvedFooter = computed<TemplateRef<unknown> | null>(() => {
    if (this.footerRef()) return this.footerRef() ?? null;
    const tpl = this.fTemplates().find((t) => t.fTemplate() === 'footer');
    return tpl?.templateRef ?? null;
  });

  readonly resolvedContent = computed<TemplateRef<unknown> | null>(() => {
    if (this.contentRef()) return this.contentRef() ?? null;
    const tpl = this.fTemplates().find((t) => t.fTemplate() === 'content');
    return tpl?.templateRef ?? null;
  });

  private readonly isFull = computed(
    () => this.fullScreen() || this.position() === 'full',
  );

  readonly panelClass = computed(() => {
    const pos = this.position();
    const full = this.isFull();
    const sizeClass = full ? 'w-full' : 'w-80';
    const base =
      'relative bg-(--f-overlay-popover-background) shadow-lg flex flex-col h-full overflow-y-auto pointer-events-auto';
    const posMap: Record<string, string> = {
      right: `${base} ml-auto ${sizeClass} drawer-right`,
      left: `${base} mr-auto ${sizeClass} drawer-left`,
      top: `${base} w-full h-64 mb-auto drawer-top`,
      bottom: `${base} w-full h-64 mt-auto drawer-bottom`,
    };
    const key = full && pos !== 'top' && pos !== 'bottom' ? 'right' : pos;
    return `${posMap[key] ?? posMap['right']} ${this.styleClass()}`.trim();
  });

  private readonly _rendered = signal(false);
  readonly rendered = this._rendered.asReadonly();
  private readonly _closing = signal(false);
  readonly closing = this._closing.asReadonly();
  private readonly _zIndex = signal<number | null>(null);
  readonly zIndex = this._zIndex.asReadonly();

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private _previouslyFocused: HTMLElement | null = null;
  private _scrollLocked = false;

  constructor() {
    effect(() => {
      if (this.visible()) {
        this._closing.set(false);
        this._rendered.set(true);
        this._zIndex.set(this._overlayStack.open());
        this._previouslyFocused =
          typeof document !== 'undefined'
            ? (document.activeElement as HTMLElement | null)
            : null;
        if (this.modal() && this.blockScroll()) {
          this._overlayStack.lockScroll();
          this._scrollLocked = true;
        }
        this.onShow.emit();
        setTimeout(() => this.focusPanel(), 0);
      } else if (this._rendered()) {
        this._closing.set(true);
        if (this._scrollLocked) {
          this._overlayStack.unlockScroll();
          this._scrollLocked = false;
        }
        if (this.returnFocusOnClose()) this._previouslyFocused?.focus();
        this._previouslyFocused = null;
        setTimeout(() => {
          this._rendered.set(false);
          this._closing.set(false);
          this._zIndex.set(null);
        }, CLOSE_ANIMATION_MS);
      }
    });

    inject(DestroyRef).onDestroy(() => {
      if (this._scrollLocked) {
        this._overlayStack.unlockScroll();
        this._scrollLocked = false;
      }
    });
  }

  onEscape(): void {
    if (this.visible() && this.closeOnEscape()) this.close();
  }

  close(): void {
    this.visible.set(false);
    this.onHide.emit();
  }

  private focusPanel(): void {
    const panelEl = this.panelRef()?.nativeElement;
    if (!panelEl) return;
    const focusable = panelEl.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (focusable ?? panelEl).focus();
  }

  private getFocusable(): HTMLElement[] {
    const panelEl = this.panelRef()?.nativeElement;
    if (!panelEl) return [];
    return Array.from(
      panelEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
  }

  onTab(event: Event): void {
    if (!this.modal()) return;
    const focusables = this.getFocusable();
    if (!focusables.length) return;
    if (document.activeElement === focusables[focusables.length - 1]) {
      event.preventDefault();
      focusables[0].focus();
    }
  }

  onShiftTab(event: Event): void {
    if (!this.modal()) return;
    const focusables = this.getFocusable();
    if (!focusables.length) return;
    if (document.activeElement === focusables[0]) {
      event.preventDefault();
      focusables[focusables.length - 1].focus();
    }
  }
}
