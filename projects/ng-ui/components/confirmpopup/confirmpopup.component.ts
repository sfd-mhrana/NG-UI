import { booleanAttribute, Component, computed, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ButtonComponent } from '../button/button.component';
import { ConfirmationService } from '../../services/confirmation.service';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { overlayPosition } from '../shared/overlay-position';

const FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'f-confirmpopup',
  imports: [UiIconComponent, ButtonComponent],
  host: {
    class: 'block',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
  styles: [`
    @keyframes confirmpopup-in { from { opacity: 0; transform: scale(0.95) translateY(-4px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    .confirmpopup-panel { animation: confirmpopup-in 0.15s cubic-bezier(0.16, 1, 0.3, 1); }
  `],
  template: `
    @if (activeConfirmation(); as c) {
      @if (c.target) {
        <div
          #panel
          class="confirmpopup-panel fixed w-72 bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay p-4"
          [class]="styleClass()"
          [style]="style()"
          [style.top.px]="top()"
          [style.left.px]="left()"
          [style.z-index]="zIndex()"
          role="alertdialog"
          [attr.aria-labelledby]="c.header ? headerId : null"
          [attr.aria-describedby]="c.message ? descId : null"
          (click)="$event.stopPropagation()"
          (keydown.tab)="onTab($event)"
          (keydown.shift.tab)="onShiftTab($event)"
        >
          <div class="flex items-start gap-3">
            @if (resolvedIcon(c)) {
              <ui-icon [name]="resolvedIcon(c)" class="text-lg shrink-0 mt-0.5" [style.color]="'var(--f-yellow-500)'"></ui-icon>
            }
            <div class="flex-1 min-w-0">
              @if (c.header) { <div [id]="headerId" class="text-sm font-semibold text-(--f-text-color)">{{ c.header }}</div> }
              @if (c.message) { <p [id]="descId" class="text-sm text-(--f-text-muted-color) mt-1" [innerHTML]="c.message"></p> }
            </div>
          </div>
          <div class="flex justify-end gap-2 mt-3">
            @if (c.rejectVisible !== false) {
              <f-button
                severity="secondary"
                [outlined]="true"
                size="small"
                [label]="resolvedRejectLabel(c)"
                [icon]="resolvedRejectIcon(c)"
                [styleClass]="c.rejectButtonStyleClass ?? rejectButtonStyleClass()"
                [autofocus]="defaultFocus() === 'reject'"
                (onClick)="reject(c.reject)"
              ></f-button>
            }
            @if (c.acceptVisible !== false) {
              <f-button
                size="small"
                [label]="resolvedAcceptLabel(c)"
                [icon]="resolvedAcceptIcon(c)"
                [styleClass]="c.acceptButtonStyleClass ?? acceptButtonStyleClass()"
                [autofocus]="defaultFocus() === 'accept'"
                (onClick)="accept(c.accept)"
              ></f-button>
            }
          </div>
        </div>
      }
    }
  `,
})
export class ConfirmPopupComponent {
  private static idCounter = 0;
  protected readonly headerId = `f-confirmpopup-header-${++ConfirmPopupComponent.idCounter}`;
  protected readonly descId = `f-confirmpopup-desc-${ConfirmPopupComponent.idCounter}`;

  readonly confirmationService = inject(ConfirmationService);
  private readonly _overlayStack = inject(OverlayStackService);
  readonly key = input<string | undefined>(undefined);

  readonly acceptLabel = input<string>('');
  readonly rejectLabel = input<string>('');
  readonly acceptIcon = input<string>('');
  readonly rejectIcon = input<string>('');
  readonly acceptButtonStyleClass = input<string>('');
  readonly rejectButtonStyleClass = input<string>('');
  readonly defaultFocus = input<'accept' | 'reject' | 'none'>('accept');
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  readonly dismissable = input(true, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly _placement = overlayPosition({
    active: () => !!this.activeConfirmation()?.target,
    anchor: () => this.activeConfirmation()?.target as HTMLElement | null,
    panel: () => this.panelRef()?.nativeElement,
    // A confirm popup is short; clamping it could hide the action buttons.
    options: () => ({ gap: 8, clampHeight: false }),
  });
  readonly top = computed(() => this._placement()?.top ?? 0);
  readonly left = computed(() => this._placement()?.left ?? 0);
  private readonly _zIndex = signal<number | null>(null);
  readonly zIndex = this._zIndex.asReadonly();

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');

  readonly activeConfirmation = computed(() => {
    const c = this.confirmationService.confirmation();
    if (!c?.target) return null;
    return (c.key ?? undefined) === this.key() ? c : null;
  });

  constructor() {
    effect(() => {
      const c = this.activeConfirmation();
      if (c?.target) {
        this._zIndex.set(this._overlayStack.open());
      } else {
        this._zIndex.set(null);
      }
    });

    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed())
        .subscribe(() => {
          if (this.activeConfirmation()) this.confirmationService.close();
        });
    }
  }

  resolvedIcon(c: { icon?: string }): string {
    return c.icon || '';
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

  onDocumentClick(e: MouseEvent): void {
    if (!this.dismissable()) return;
    const c = this.activeConfirmation();
    if (!c?.target) return;
    if (c.target !== e.target && !(c.target as HTMLElement).contains?.(e.target as Node)) {
      this.confirmationService.close();
    }
  }

  private getFocusable(): HTMLElement[] {
    const panelEl = this.panelRef()?.nativeElement;
    if (!panelEl) return [];
    return Array.from(panelEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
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
