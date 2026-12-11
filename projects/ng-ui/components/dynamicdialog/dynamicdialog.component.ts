import { Component, computed, effect, inject, Injector } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import {
  DynamicDialogService,
  DynamicDialogState,
  DYNAMIC_DIALOG_DATA,
  DYNAMIC_DIALOG_REF,
} from './dynamicdialog.service';

@Component({
  selector: 'f-dynamicdialog',
  imports: [NgComponentOutlet, UiIconComponent],
  host: { class: 'block', '(document:keydown.escape)': 'onEscape()' },
  styles: [`
    @keyframes dynamicdialog-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
    @keyframes dynamicdialog-panel-in { from { opacity: 0; transform: scale(0.95) translateY(-8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    .dynamicdialog-backdrop { animation: dynamicdialog-backdrop-in 0.15s ease-out; }
    .dynamicdialog-panel { animation: dynamicdialog-panel-in 0.22s cubic-bezier(0.16, 1, 0.3, 1); }
  `],
  template: `
    @for (s of dialogService.states(); track s.id) {
      <div class="fixed inset-0 flex items-center justify-center p-4" [class.pointer-events-none]="s.config.modal === false" [style.z-index]="s.zIndex">
        @if (s.config.modal !== false) {
          <div
            class="dynamicdialog-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            (click)="s.config.dismissableMask && s.config.closable !== false && s.ref.close()"
          ></div>
        }
        <div
          [class]="panelClass(s)"
          [style]="panelStyle(s)"
          role="dialog"
          [attr.aria-modal]="s.config.modal !== false ? 'true' : null"
          [attr.aria-labelledby]="s.config.header ? 'f-dynamicdialog-header-' + s.id : null"
        >
          @if (s.config.header || s.config.closable !== false) {
            <div class="flex items-center justify-between px-6 py-4 border-b border-(--f-content-border-color) shrink-0">
              <h2 [id]="'f-dynamicdialog-header-' + s.id" class="text-base font-semibold text-(--f-text-color) tracking-tight">{{ s.config.header }}</h2>
              @if (s.config.closable !== false) {
                <button
                  type="button"
                  aria-label="Close"
                  class="w-7 h-7 flex items-center justify-center rounded-lg cursor-pointer text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-hover-background) transition-all duration-[var(--f-transition-duration)]"
                  (click)="s.ref.close()"
                >
                  <ui-icon name="times" class="text-xs"></ui-icon>
                </button>
              }
            </div>
          }
          <div class="px-6 py-5 overflow-y-auto flex-1">
            <ng-container [ngComponentOutlet]="s.component" [ngComponentOutletInjector]="childInjector(s)" />
          </div>
          @if (s.config.footer) {
            <div class="px-6 py-4 border-t border-(--f-content-border-color) shrink-0 flex items-center justify-end gap-2 bg-(--f-content-hover-background)/50">
              <ng-container [ngComponentOutlet]="s.config.footer" [ngComponentOutletInjector]="childInjector(s)" />
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class DynamicDialogComponent {
  readonly dialogService = inject(DynamicDialogService);
  private readonly _parentInjector = inject(Injector);

  private readonly injectorCache = new Map<number, Injector>();

  constructor() {
    effect(() => {
      const liveIds = new Set(this.dialogService.states().map((s) => s.id));
      for (const id of this.injectorCache.keys()) {
        if (!liveIds.has(id)) this.injectorCache.delete(id);
      }
    });
  }

  childInjector(state: DynamicDialogState): Injector {
    let injector = this.injectorCache.get(state.id);
    if (!injector) {
      injector = Injector.create({
        parent: this._parentInjector,
        providers: [
          { provide: DYNAMIC_DIALOG_DATA, useValue: state.config.data },
          { provide: DYNAMIC_DIALOG_REF, useValue: state.ref },
        ],
      });
      this.injectorCache.set(state.id, injector);
    }
    return injector;
  }

  panelStyle(state: DynamicDialogState): Record<string, string> {
    return {
      width: state.config.width || '32rem',
      ...(state.config.height ? { height: state.config.height } : {}),
      ...(state.config.style ?? {}),
    };
  }

  panelClass(state: DynamicDialogState): string {
    const base = 'dynamicdialog-panel relative bg-(--f-overlay-popover-background) rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden max-w-[calc(100vw-2rem)] pointer-events-auto';
    return `${base} ${state.config.styleClass ?? ''}`.trim();
  }

  readonly topState = computed(() => {
    const states = this.dialogService.states();
    return states[states.length - 1] ?? null;
  });

  onEscape(): void {
    const top = this.topState();
    if (top && top.config.closeOnEscape !== false) top.ref.close();
  }
}
