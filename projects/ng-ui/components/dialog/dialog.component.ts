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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { OverlayStackService } from '../../services/overlay-stack.service';

const CLOSE_ANIMATION_MS = 180;
const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export type DialogPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'topleft'
  | 'topright'
  | 'bottomleft'
  | 'bottomright';

@Component({
  selector: 'f-dialog',
  imports: [NgTemplateOutlet, UiIconComponent],
  host: { '(document:keydown.escape)': 'onEscape()' },
  styles: [
    `
      @keyframes dialog-backdrop-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes dialog-backdrop-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @keyframes dialog-panel-in {
        from {
          opacity: 0;
          transform: scale(0.95) translateY(-8px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }
      @keyframes dialog-panel-out {
        from {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
        to {
          opacity: 0;
          transform: scale(0.95) translateY(-8px);
        }
      }
      .dialog-backdrop {
        animation: dialog-backdrop-in 0.15s ease-out;
      }
      .dialog-backdrop.closing {
        animation: dialog-backdrop-out ${CLOSE_ANIMATION_MS}ms ease-in forwards;
      }
      .dialog-panel {
        animation: dialog-panel-in 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .dialog-panel.closing {
        animation: dialog-panel-out ${CLOSE_ANIMATION_MS}ms
          cubic-bezier(0.4, 0, 1, 1) forwards;
      }
      .dialog-resize-handle {
        position: absolute;
        right: 0;
        bottom: 0;
        width: 1rem;
        height: 1rem;
        cursor: nwse-resize;
      }
    `,
  ],
  template: `
    @if (rendered()) {
      <div
        class="fixed inset-0 flex p-4"
        [style.z-index]="zIndex()"
        [class]="containerPositionClass()"
        [class.pointer-events-none]="!modal()"
      >
        @if (modal()) {
          <div
            class="dialog-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            [class.closing]="closing()"
            (click)="dismissableMask() && closable() && close()"
          ></div>
        }
        <div
          #panel
          [class]="panelClass()"
          [class.closing]="closing()"
          [style]="panelStyle()"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="header() ? headerId : null"
          (keydown.tab)="onTab($event)"
          (keydown.shift.tab)="onShiftTab($event)"
        >
          @if (resizable() && !maximized()) {
            <div
              class="dialog-resize-handle"
              (pointerdown)="onResizeStart($event)"
            ></div>
          }
          @if (header() || resolvedHeader() || closable() || maximizable()) {
            <div
              class="flex items-center justify-between px-6 py-4 border-b border-(--f-content-border-color) shrink-0"
              [class.cursor-move]="draggable() && !maximized()"
              (pointerdown)="onDragStart($event)"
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
              <div class="flex items-center gap-1">
                @if (maximizable()) {
                  <button
                    type="button"
                    [attr.aria-label]="maximized() ? 'Restore' : 'Maximize'"
                    class="w-7 h-7 flex items-center justify-center rounded-lg cursor-pointer text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-hover-background) transition-all duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus"
                    (click)="toggleMaximize()"
                  >
                    <ui-icon
                      [name]="maximized() ? 'minimize-2' : 'window-maximize'"
                      class="text-xs"
                    ></ui-icon>
                  </button>
                }
                @if (closable()) {
                  <button
                    type="button"
                    aria-label="Close"
                    class="w-7 h-7 flex items-center justify-center rounded-lg cursor-pointer text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-hover-background) transition-all duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus"
                    (click)="close()"
                  >
                    <ui-icon name="times" class="text-xs"></ui-icon>
                  </button>
                }
              </div>
            </div>
          }
          <div class="px-6 py-5 overflow-y-auto flex-1">
            <ng-content />
          </div>
          @if (resolvedFooter()) {
            <div
              class="px-6 py-4 border-t border-(--f-content-border-color) shrink-0 flex items-center justify-end gap-2 bg-(--f-content-hover-background)/50"
            >
              <ng-container [ngTemplateOutlet]="resolvedFooter()" />
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class DialogComponent {
  private static idCounter = 0;
  private readonly _overlayStack = inject(OverlayStackService);
  protected readonly headerId = `f-dialog-header-${++DialogComponent.idCounter}`;

  readonly header = input<string>('');
  readonly visible = model<boolean>(false);
  readonly modal = input(true, { transform: booleanAttribute });
  readonly closable = input(true, { transform: booleanAttribute });
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly dismissableMask = input(false, { transform: booleanAttribute });
  readonly resizable = input(true, { transform: booleanAttribute });
  readonly draggable = input(false, { transform: booleanAttribute });
  readonly maximizable = input(false, { transform: booleanAttribute });
  readonly blockScroll = input(false, { transform: booleanAttribute });
  readonly returnFocusOnClose = input(true, { transform: booleanAttribute });
  readonly position = input<DialogPosition>('center');
  readonly style = input<Record<string, string> | null>(null);
  readonly styleClass = input<string>('');
  readonly breakpoints = input<Record<string, string> | null>(null);

  private readonly _resizedSize = signal<{
    width: string;
    height: string;
  } | null>(null);
  private readonly _dragPosition = signal<Record<string, string> | null>(null);
  private readonly _maximized = signal(false);
  readonly maximized = this._maximized.asReadonly();

  private readonly _windowWidth = signal(
    typeof window !== 'undefined'
      ? window.innerWidth
      : Number.POSITIVE_INFINITY,
  );

  private readonly breakpointWidth = computed<string | null>(() => {
    const bp = this.breakpoints();
    if (!bp) return null;
    const width = this._windowWidth();
    const match = Object.entries(bp)
      .map(([key, value]) => [parseInt(key, 10), value] as const)
      .filter(([px]) => !Number.isNaN(px))
      .sort((a, b) => a[0] - b[0])
      .find(([px]) => width <= px);
    return match ? match[1] : null;
  });

  readonly panelStyle = computed<Record<string, string>>(() => {
    const maximizedStyle: Record<string, string> = {
      width: '100vw',
      height: '100vh',
      maxWidth: '100vw',
      maxHeight: '100vh',
      margin: '0',
    };
    if (this._maximized()) return maximizedStyle;
    return {
      width: '32rem',
      ...this.style(),
      ...(this.breakpointWidth() ? { width: this.breakpointWidth()! } : {}),
      ...(this._resizedSize() ?? {}),
      ...(this._dragPosition() ?? {}),
    };
  });

  readonly containerPositionClass = computed(() => {
    const map: Record<DialogPosition, string> = {
      center: 'items-center justify-center',
      top: 'items-start justify-center',
      bottom: 'items-end justify-center',
      left: 'items-center justify-start',
      right: 'items-center justify-end',
      topleft: 'items-start justify-start',
      topright: 'items-start justify-end',
      bottomleft: 'items-end justify-start',
      bottomright: 'items-end justify-end',
    };
    return map[this.position()] ?? map['center'];
  });

  readonly panelClass = computed(() => {
    const max = this._maximized();
    const base =
      'dialog-panel relative bg-(--f-overlay-popover-background) shadow-2xl flex flex-col overflow-hidden pointer-events-auto';
    const shape = max
      ? 'inset-0 w-screen h-screen rounded-none'
      : 'rounded-2xl max-h-[90vh] max-w-[calc(100vw-2rem)]';
    return `${base} ${shape} ${this.styleClass()}`.trim();
  });

  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onMaximize = output<{ maximized: boolean }>();

  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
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
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed())
        .subscribe(() => this._windowWidth.set(window.innerWidth));
    }

    effect(() => {
      const visible = this.visible();
      if (visible) {
        this._closing.set(false);
        this._rendered.set(true);
        this._zIndex.set(this._overlayStack.open());
        this._previouslyFocused =
          typeof document !== 'undefined'
            ? (document.activeElement as HTMLElement | null)
            : null;
        if (this.modal() || this.blockScroll()) {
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
        this._resizedSize.set(null);
        this._dragPosition.set(null);
        this._maximized.set(false);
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
    if (this.visible() && this.closable() && this.closeOnEscape()) this.close();
  }

  close(): void {
    this.visible.set(false);
    this.onHide.emit();
  }

  toggleMaximize(): void {
    this._maximized.update((v) => !v);
    if (this._maximized()) {
      this._resizedSize.set(null);
      this._dragPosition.set(null);
    }
    this.onMaximize.emit({ maximized: this._maximized() });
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

  onDragStart(event: PointerEvent): void {
    if (!this.draggable() || this.maximized()) return;
    if ((event.target as HTMLElement).closest('button')) return;
    const panel = this.panelRef()?.nativeElement;
    if (!panel) return;
    event.preventDefault();
    const rect = panel.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const startLeft = rect.left;
    const startTop = rect.top;
    this._dragPosition.set({
      position: 'fixed',
      margin: '0',
      left: `${startLeft}px`,
      top: `${startTop}px`,
    });

    const onMove = (e: PointerEvent): void => {
      const left = Math.max(0, startLeft + (e.clientX - startX));
      const top = Math.max(0, startTop + (e.clientY - startY));
      this._dragPosition.set({
        position: 'fixed',
        margin: '0',
        left: `${left}px`,
        top: `${top}px`,
      });
    };
    const onUp = (): void => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  onResizeStart(event: PointerEvent): void {
    event.preventDefault();
    const panel = this.panelRef()?.nativeElement;
    if (!panel) return;
    const startWidth = panel.offsetWidth;
    const startHeight = panel.offsetHeight;
    const startX = event.clientX;
    const startY = event.clientY;

    const onMove = (e: PointerEvent): void => {
      const width = Math.max(240, startWidth + (e.clientX - startX));
      const height = Math.max(160, startHeight + (e.clientY - startY));
      this._resizedSize.set({
        width: `${Math.min(width, window.innerWidth - 32)}px`,
        height: `${Math.min(height, window.innerHeight - 32)}px`,
      });
    };
    const onUp = (): void => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }
}
