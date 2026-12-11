import { afterNextRender, booleanAttribute, Component, computed, input, output, signal } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';

export type MessageSeverity = 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast';

@Component({
  selector: 'f-message',
  imports: [UiIconComponent],
  host: {
    class: 'block',
    '[style.display]': "visible() ? null : 'none'",
  },
  template: `
    <div [class]="classes()" role="alert">
      <ui-icon [name]="iconName()" [class]="'mt-0.5 shrink-0 ' + iconColor()"></ui-icon>
      <div class="flex-1 min-w-0 text-sm leading-snug">
        @if (text()) { <span [innerHTML]="text()"></span> }
        <ng-content />
      </div>
      @if (closable()) {
        <button
          type="button"
          aria-label="Close"
          class="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-md opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
          (click)="close($event)"
        >
          <ui-icon name="times" [size]="12"></ui-icon>
        </button>
      }
    </div>
  `,
})
export class MessageComponent {
  readonly severity = input<MessageSeverity>('info');
  readonly text = input<string>('');
  readonly icon = input<string>('');
  readonly closable = input(false, { transform: booleanAttribute });
  readonly life = input<number | undefined>(undefined);
  readonly styleClass = input<string>('');

  readonly onClose = output<void>();

  private readonly _visible = signal(true);
  readonly visible = this._visible.asReadonly();

  constructor() {
    afterNextRender(() => {
      const ms = this.life();
      if (ms) setTimeout(() => this.close(), ms);
    });
  }

  close(event?: Event): void {
    event?.stopPropagation();
    this._visible.set(false);
    this.onClose.emit();
  }

  readonly classes = computed(() => {
    const map: Record<MessageSeverity, string> = {
      success: 'flex items-start gap-2 px-3 py-2 rounded-lg bg-green-50 text-green-600 border border-green-200',
      info:    'flex items-start gap-2 px-3 py-2 rounded-lg bg-sky-50 text-sky-600 border border-sky-200',
      warn:    'flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-200',
      error:   'flex items-start gap-2 px-3 py-2 rounded-lg bg-red-50 text-red-600 border border-red-200',
      secondary: 'flex items-start gap-2 px-3 py-2 rounded-lg bg-(--f-content-hover-background) text-(--f-text-muted-color) border border-(--f-content-border-color)',
      contrast: 'flex items-start gap-2 px-3 py-2 rounded-lg bg-(--f-text-color) text-(--f-content-background) border border-(--f-text-color)',
    };
    const base = map[this.severity()] ?? map['info'];
    return this.styleClass() ? `${base} ${this.styleClass()}` : base;
  });

  readonly iconName = computed(() => {
    if (this.icon()) return this.icon();
    const map: Record<MessageSeverity, string> = {
      success: 'check-circle',
      info:    'info',
      warn:    'alert-triangle',
      error:   'x-circle',
      secondary: 'info',
      contrast: 'info',
    };
    return map[this.severity()] ?? map['info'];
  });

  readonly iconColor = computed(() => {
    const map: Record<MessageSeverity, string> = {
      success: 'text-green-600',
      info:    'text-sky-600',
      warn:    'text-amber-600',
      error:   'text-red-600',
      secondary: 'text-(--f-text-muted-color)',
      contrast: 'text-(--f-content-background)',
    };
    return map[this.severity()] ?? map['info'];
  });
}
