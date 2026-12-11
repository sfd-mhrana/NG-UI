import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ConfirmationService } from '../../services/confirmation.service';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { ButtonComponent } from '../button/button.component';
import { UiIconComponent } from '../icon/ui-icon.component';

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'f-confirmdialog',
  imports: [UiIconComponent, ButtonComponent],
  host: { class: 'block', '(document:keydown.escape)': 'onEscape()' },
  styles: [
    `
      @keyframes confirm-in {
        from {
          opacity: 0;
          transform: scale(0.95) translateY(-8px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }
      .confirm-panel {
        animation: confirm-in 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes confirm-backdrop-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      .confirm-backdrop {
        animation: confirm-backdrop-in 0.15s ease-out;
      }
    `,
  ],
  template: `
    @if (activeConfirmation(); as c) {
      @if (c.acceptVisible !== false || c.rejectVisible !== false) {
        <div
          class="fixed inset-0 flex items-center justify-center p-4"
          [style.z-index]="zIndex()"
        >
          <div
            class="confirm-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            (click)="c.closable !== false && reject(c.reject)"
          ></div>
          <div
            #panel
            class="confirm-panel relative bg-(--f-overlay-popover-background) rounded-2xl shadow-2xl w-full max-w-sm mx-auto overflow-hidden"
            [class]="styleClass()"
            [style]="style()"
            role="alertdialog"
            aria-modal="true"
            [attr.aria-labelledby]="c.header ? headerId : null"
            [attr.aria-describedby]="c.message ? descId : null"
            (keydown.tab)="onTab($event)"
            (keydown.shift.tab)="onShiftTab($event)"
          >
            <div class="p-6">
              <div class="flex items-start gap-4">
                @if (resolvedIcon(c)) {
                  <div
                    class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    [style.background-color]="
                      'color-mix(in srgb, var(--f-yellow-500) 12%, transparent)'
                    "
                  >
                    <ui-icon
                      [name]="resolvedIcon(c)"
                      class="text-lg"
                      [style.color]="'var(--f-yellow-500)'"
                    ></ui-icon>
                  </div>
                }
                <div class="flex-1 min-w-0">
                  @if (c.header) {
                    <h3
                      [id]="headerId"
                      class="text-base font-semibold text-(--f-text-color) tracking-tight"
                    >
                      {{ c.header }}
                    </h3>
                  }
                  @if (c.message) {
                    <p
                      [id]="descId"
                      class="text-sm text-(--f-text-muted-color) mt-1 leading-relaxed"
                      [innerHTML]="c.message"
                    ></p>
                  }
                </div>
              </div>
            </div>
            <div
              class="flex justify-end gap-2 px-6 py-2 bg-(--f-content-hover-background)/60 border-t border-(--f-content-border-color)"
            >
              @if (c.rejectVisible !== false) {
                <f-button
                  severity="secondary"
                  [outlined]="true"
                  [label]="resolvedRejectLabel(c)"
                  [icon]="resolvedRejectIcon(c)"
                  [styleClass]="
                    c.rejectButtonStyleClass ?? rejectButtonStyleClass()
                  "
                  [autofocus]="defaultFocus() === 'reject'"
                  (onClick)="reject(c.reject)"
                ></f-button>
              }
              @if (c.acceptVisible !== false) {
                <f-button
                  [label]="resolvedAcceptLabel(c)"
                  [icon]="resolvedAcceptIcon(c)"
                  [styleClass]="
                    c.acceptButtonStyleClass ?? acceptButtonStyleClass()
                  "
                  [autofocus]="defaultFocus() === 'accept'"
                  (onClick)="accept(c.accept)"
                ></f-button>
              }
            </div>
          </div>
        </div>
      }
    }
  `,
})
export class ConfirmDialog {
  private static idCounter = 0;
  protected readonly headerId = `f-confirmdialog-header-${++ConfirmDialog.idCounter}`;
  protected readonly descId = `f-confirmdialog-desc-${ConfirmDialog.idCounter}`;

  readonly confirmationService = inject(ConfirmationService);
  private readonly _overlayStack = inject(OverlayStackService);
  readonly key = input<string | undefined>(undefined);

  readonly icon = input<string>('');
  readonly acceptLabel = input<string>('');
  readonly rejectLabel = input<string>('');
  readonly acceptIcon = input<string>('');
  readonly rejectIcon = input<string>('');
  readonly acceptButtonStyleClass = input<string>('');
  readonly rejectButtonStyleClass = input<string>('');
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly blockScroll = input(true, { transform: booleanAttribute });
  readonly defaultFocus = input<'accept' | 'reject' | 'none'>('accept');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly activeConfirmation = computed(() => {
    const c = this.confirmationService.confirmation();
    if (!c || c.target) return null;
    return (c.key ?? undefined) === this.key() ? c : null;
  });

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private _previouslyFocused: HTMLElement | null = null;
  private _scrollLocked = false;
  private readonly _zIndex = signal<number | null>(null);
  readonly zIndex = this._zIndex.asReadonly();

  constructor() {
    effect(() => {
      const visible = !!this.activeConfirmation();
      if (visible) {
        this._zIndex.set(this._overlayStack.open());
        this._previouslyFocused =
          typeof document !== 'undefined'
            ? (document.activeElement as HTMLElement | null)
            : null;
        if (this.blockScroll()) {
          this._overlayStack.lockScroll();
          this._scrollLocked = true;
        }
      } else {
        this._zIndex.set(null);
        if (this._scrollLocked) {
          this._overlayStack.unlockScroll();
          this._scrollLocked = false;
        }
        this._previouslyFocused?.focus();
        this._previouslyFocused = null;
      }
    });

    inject(DestroyRef).onDestroy(() => {
      if (this._scrollLocked) {
        this._overlayStack.unlockScroll();
        this._scrollLocked = false;
      }
    });
  }

  resolvedIcon(c: { icon?: string }): string {
    return c.icon || this.icon();
  }

  resolvedAcceptLabel(c: { acceptLabel?: string }): string {
    return c.acceptLabel || this.acceptLabel() || 'Yes';
  }

  resolvedRejectLabel(c: { rejectLabel?: string }): string {
    return c.rejectLabel || this.rejectLabel() || 'No';
  }

  resolvedAcceptIcon(c: { acceptIcon?: string }): string {
    return c.acceptIcon || this.acceptIcon();
  }

  resolvedRejectIcon(c: { rejectIcon?: string }): string {
    return c.rejectIcon || this.rejectIcon();
  }

  onEscape(): void {
    const c = this.activeConfirmation();
    const closeOnEscape = c?.closeOnEscape ?? this.closeOnEscape();
    if (c && closeOnEscape) this.reject(c.reject);
  }

  accept(fn?: () => void): void {
    fn?.();
    this.confirmationService.close();
  }

  reject(fn?: () => void): void {
    fn?.();
    this.confirmationService.close();
  }

  private getFocusable(): HTMLElement[] {
    const panelEl = this.panelRef()?.nativeElement;
    if (!panelEl) return [];
    return Array.from(
      panelEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
  }

  onTab(event: Event): void {
    const focusables = this.getFocusable();
    if (!focusables.length) return;
    if (document.activeElement === focusables[focusables.length - 1]) {
      event.preventDefault();
      focusables[0].focus();
    }
  }

  onShiftTab(event: Event): void {
    const focusables = this.getFocusable();
    if (!focusables.length) return;
    if (document.activeElement === focusables[0]) {
      event.preventDefault();
      focusables[focusables.length - 1].focus();
    }
  }
}
