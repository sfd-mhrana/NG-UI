import { booleanAttribute, Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { UiIconComponent } from '../icon/ui-icon.component';
import { overlayPosition } from '../shared/overlay-position';

export type PopoverAppendTo = 'self' | 'body';

@Component({
  selector: 'f-popover',
  imports: [UiIconComponent],
  host: {
    class: 'block',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
  styles: [`
    @keyframes popover-in { from { opacity: 0; transform: scale(0.95) translateY(-4px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    .popover-panel { animation: popover-in 0.15s cubic-bezier(0.16, 1, 0.3, 1); transform-origin: top; }
  `],
  template: `
    @if (visible()) {
      <div
        #panel
        tabindex="-1"
        role="dialog"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-labelledby]="ariaLabelledBy() || null"
        [class]="panelClass()"
        [style]="panelStyle()"
        [style.top.px]="appendTo() === 'body' ? top() : null"
        [style.left.px]="appendTo() === 'body' ? left() : null"
        [style.max-height.px]="appendTo() === 'body' ? maxHeight() : null"
        (click)="$event.stopPropagation()"
      >
        @if (showCloseIcon()) {
          <button
            type="button"
            class="absolute top-2 right-2 inline-flex items-center justify-center w-6 h-6 rounded-md text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-hover-background) transition-colors cursor-pointer focus:outline-none focus-visible:ring-focus"
            [attr.aria-label]="closeAriaLabel()"
            (click)="onCloseIconClick($event)"
          >
            <ui-icon name="times" class="text-xs"></ui-icon>
          </button>
        }
        <ng-content />
      </div>
    }
  `,
})
export class PopoverComponent {
  readonly dismissable = input(true, { transform: booleanAttribute });
  readonly appendTo = input<PopoverAppendTo>('body');
  readonly showCloseIcon = input(false, { transform: booleanAttribute });
  readonly closeAriaLabel = input<string>('Close');
  readonly focusOnShow = input(true, { transform: booleanAttribute });
  readonly returnFocusOnHide = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string>('');
  readonly ariaLabelledBy = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly styleClass = input<string>('');
  readonly breakpoints = input<Record<string, string> | null>(null);

  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');

  private readonly _placement = overlayPosition({
    active: () => this.visible() && this.appendTo() === 'body',
    anchor: () => this._anchor,
    panel: () => this.panelRef()?.nativeElement,
    options: () => ({ gap: 6 }),
  });
  readonly top = computed(() => this._placement()?.top ?? 0);
  readonly left = computed(() => this._placement()?.left ?? 0);
  readonly maxHeight = computed(() => this._placement()?.maxHeight ?? null);

  private _anchor: HTMLElement | null = null;
  private _previouslyFocused: HTMLElement | null = null;

  private readonly _windowWidth = signal(
    typeof window !== 'undefined' ? window.innerWidth : Number.POSITIVE_INFINITY,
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

  readonly panelStyle = computed<Record<string, string>>(() => ({
    ...this.style(),
    ...(this.breakpointWidth() ? { width: this.breakpointWidth()! } : {}),
  }));

  // appendTo="self" relies on the consumer wrapping the anchor + <f-popover> in a
  // `position: relative` container (see f-colorpicker) and anchors via CSS instead
  // of viewport math. appendTo="body" (default) tracks the anchor with fixed
  // positioning, which already escapes ancestor overflow clipping without a real
  // DOM reparent.
  readonly panelClass = computed(() => {
    const position = this.appendTo() === 'self' ? 'absolute top-full left-0 mt-1.5' : 'fixed overflow-auto';
    return `popover-panel ${position} z-50 bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay min-w-48 max-w-sm ${this.styleClass()}`;
  });

  constructor() {
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed())
        .subscribe(() => this._windowWidth.set(window.innerWidth));
    }
  }

  toggle(event: Event): void {
    this._anchor = event.target as HTMLElement;
    if (this.visible()) { this.hide(); return; }
    this.showInternal();
  }

  show(event: Event): void {
    this._anchor = event.target as HTMLElement;
    this.showInternal();
  }

  private showInternal(): void {
    this._previouslyFocused = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    this._visible.set(true);
    this.onShow.emit();
    setTimeout(() => {
      if (this.focusOnShow()) this.focusPanel();
    }, 0);
  }

  hide(): void {
    if (!this._visible()) return;
    this._visible.set(false);
    this.onHide.emit();
    if (this.returnFocusOnHide()) this._previouslyFocused?.focus();
    this._previouslyFocused = null;
  }

  private focusPanel(): void {
    const panelEl = this.panelRef()?.nativeElement;
    if (!panelEl) return;
    const focusable = panelEl.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    (focusable ?? panelEl).focus();
  }

  onCloseIconClick(event: Event): void {
    event.stopPropagation();
    this.hide();
  }

  onEscape(): void {
    if (this.visible()) this.hide();
  }

  onDocumentClick(e: Event): void {
    if (this.dismissable() && this.visible() && !this._anchor?.contains(e.target as Node)) {
      this.hide();
    }
  }
}
