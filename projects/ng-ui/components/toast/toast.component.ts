import { Component, computed, contentChild, effect, inject, input, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { MessageService, UiMessage, UiMessageSeverity } from '../../services/message.service';

const POSITION_CLASSES: Record<string, string> = {
  'top-right': 'top-5 right-5 items-end',
  'top-left': 'top-5 left-5 items-start',
  'top-center': 'top-5 left-1/2 -translate-x-1/2 items-center',
  'bottom-right': 'bottom-5 right-5 items-end',
  'bottom-left': 'bottom-5 left-5 items-start',
  'bottom-center': 'bottom-5 left-1/2 -translate-x-1/2 items-center',
  'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 items-center',
};

@Component({
  selector: 'f-toast',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: {
    '[class]': 'hostClass()',
  },
  styles: [`
    @keyframes toast-in { from { opacity: 0; transform: translateX(calc(100% + 1.25rem)) scale(0.95); } to { opacity: 1; transform: translateX(0) scale(1); } }
    @keyframes toast-out { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.9); } }
    .toast-item { animation: toast-in 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
    .toast-item.leaving { animation: toast-out 0.18s ease-in forwards; }
  `],
  template: `
    @for (msg of visibleMessages(); track msg.id) {
      <div
        class="toast-item w-full flex items-start gap-3 px-3.5 py-3 f-overlay border pointer-events-auto"
        [class.leaving]="msg.closing"
        [style.background]="severityBg(msg.severity)"
        [style.color]="severityColor(msg.severity)"
        [style.border-color]="severityBorder(msg.severity)"
        role="alert"
        [attr.aria-live]="msg.severity === 'error' ? 'assertive' : 'polite'"
        (click)="dismiss(msg.id)"
        (mouseenter)="onMouseEnter(msg.id)"
        (mouseleave)="onMouseLeave(msg.id)"
      >
        @if (messageTemplate()) {
          <ng-container [ngTemplateOutlet]="messageTemplate()" [ngTemplateOutletContext]="{ $implicit: msg }"></ng-container>
        } @else {
          <ui-icon [name]="iconName(msg.severity)" class="mt-0.5 shrink-0 text-base" [style.color]="severityColor(msg.severity)"></ui-icon>
          <div class="flex-1 min-w-0">
            @if (msg.summary) {
              <div class="font-semibold text-sm leading-snug" [innerHTML]="msg.summary"></div>
            }
            @if (msg.detail) {
              <div class="text-xs opacity-75 mt-1 leading-snug" [innerHTML]="msg.detail"></div>
            }
          </div>
          <button
            type="button"
            class="inline-flex items-center justify-center shrink-0 opacity-40 hover:opacity-80 transition-opacity p-1 rounded-md hover:bg-black/5 -mr-0.5 cursor-pointer"
            (click)="$event.stopPropagation(); dismiss(msg.id)"
            aria-label="Dismiss"
          >
            <ui-icon name="times" class="text-xs"></ui-icon>
          </button>
        }
      </div>
    }
  `,
})
export class ToastComponent {
  readonly messageService = inject(MessageService);
  readonly key = input<string | undefined>(undefined);
  readonly position = input<
    'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center' | 'center'
  >('top-right');

  readonly onClose = output<UiMessage>();

  readonly messageTemplate = contentChild<TemplateRef<{ $implicit: UiMessage }>>('message');

  readonly hostClass = computed(
    () =>
      `fixed z-[9999] flex flex-col gap-2.5 pointer-events-none max-w-[22rem] w-[calc(100vw-2.5rem)] ${
        POSITION_CLASSES[this.position()] ?? POSITION_CLASSES['top-right']
      }`,
  );

  private readonly serviceMessages = computed(() =>
    this.messageService.messages().filter((m) => (m.key ?? undefined) === this.key()),
  );

  private readonly _hovered = signal<Set<string>>(new Set());
  private previousDisplay: UiMessage[] = [];
  private readonly _displayMessages = signal<UiMessage[]>([]);
  readonly visibleMessages = this._displayMessages.asReadonly();

  constructor() {
    // Freezes hovered toasts in place even after the service auto-removes
    // them, so pause-on-hover works without the service needing to know
    // about hover state.
    effect(() => {
      const incoming = this.serviceMessages();
      const hovered = this._hovered();
      const incomingMap = new Map(incoming.map((m) => [m.id, m]));
      const merged: UiMessage[] = [];
      for (const m of this.previousDisplay) {
        const fresh = incomingMap.get(m.id);
        if (fresh) {
          merged.push(fresh);
          incomingMap.delete(m.id);
        } else if (hovered.has(m.id)) {
          merged.push(m);
        }
      }
      for (const m of incoming) {
        if (incomingMap.has(m.id)) merged.push(m);
      }
      const removed = this.previousDisplay.filter((p) => !merged.some((m) => m.id === p.id));
      this.previousDisplay = merged;
      this._displayMessages.set(merged);
      removed.forEach((r) => this.onClose.emit(r));
    });
  }

  onMouseEnter(id: string): void {
    this._hovered.update((s) => new Set(s).add(id));
  }

  onMouseLeave(id: string): void {
    this._hovered.update((s) => {
      const next = new Set(s);
      next.delete(id);
      return next;
    });
  }

  dismiss(id: string): void {
    this._hovered.update((s) => {
      if (!s.has(id)) return s;
      const next = new Set(s);
      next.delete(id);
      return next;
    });
    this.messageService.remove(id);
  }

  severityBg(severity: UiMessageSeverity): string {
    const map: Record<UiMessageSeverity, string> = {
      success: 'var(--f-green-50, #f0fdf4)',
      info: 'var(--f-sky-50, #f0f9ff)',
      warn: 'var(--f-amber-50, #fffbeb)',
      error: 'var(--f-red-50, #fef2f2)',
      secondary: 'var(--f-content-hover-background, #f4f4f5)',
      contrast: 'var(--f-text-color, #18181b)',
    };
    return map[severity] ?? map.info;
  }

  severityColor(severity: UiMessageSeverity): string {
    const map: Record<UiMessageSeverity, string> = {
      success: 'var(--f-green-600, #16a34a)',
      info: 'var(--f-sky-600, #0284c7)',
      warn: 'var(--f-amber-600, #d97706)',
      error: 'var(--f-red-600, #dc2626)',
      secondary: 'var(--f-text-muted-color, #71717a)',
      contrast: 'var(--f-content-background, #ffffff)',
    };
    return map[severity] ?? map.info;
  }

  severityBorder(severity: UiMessageSeverity): string {
    const map: Record<UiMessageSeverity, string> = {
      success: 'var(--f-green-200, #bbf7d0)',
      info: 'var(--f-sky-200, #bae6fd)',
      warn: 'var(--f-amber-200, #fde68a)',
      error: 'var(--f-red-200, #fecaca)',
      secondary: 'var(--f-content-border-color, #e4e4e7)',
      contrast: 'var(--f-text-color, #18181b)',
    };
    return map[severity] ?? map.info;
  }

  iconName(severity: UiMessageSeverity): string {
    const map: Record<UiMessageSeverity, string> = {
      success: 'check-circle',
      info: 'info',
      warn: 'alert-triangle',
      error: 'x-circle',
      secondary: 'info',
      contrast: 'info',
    };
    return map[severity] ?? map.info;
  }
}
