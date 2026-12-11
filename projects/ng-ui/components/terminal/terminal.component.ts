import { Component, computed, effect, ElementRef, input, output, signal, viewChild } from '@angular/core';

export interface TerminalCommandEvent {
  command: string;
}

@Component({
  selector: 'f-terminal',
  host: { class: 'block' },
  template: `
    <div #scrollContainer [class]="containerClass()" [style.height]="height()" (click)="input.focus()">
      @for (line of history(); track $index) {
        <div class="whitespace-pre-wrap break-words">
          @if (line.type === 'command') {
            <span class="text-green-400">{{ prompt() }}</span> {{ line.text }}
          } @else {
            <span>{{ line.text }}</span>
          }
        </div>
      }
      <div class="flex items-center gap-1">
        <span class="text-green-400 shrink-0">{{ prompt() }}</span>
        <input
          #input
          type="text"
          class="flex-1 bg-transparent border-none outline-none text-surface-0"
          [value]="current()"
          (input)="onCurrentInput($any($event.target).value)"
          (keydown.enter)="submit()"
          (keydown.arrowup)="recallPrevious($event)"
          (keydown.arrowdown)="recallNext($event)"
        />
      </div>
    </div>
  `,
})
export class TerminalComponent {
  readonly welcomeMessage = input<string>('');
  readonly prompt = input<string>('$');
  readonly height = input<string>('16rem');
  readonly styleClass = input<string>('');

  readonly onCommand = output<TerminalCommandEvent>();

  private readonly scrollContainer = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');

  private readonly _current = signal('');
  readonly current = this._current.asReadonly();
  private readonly _history = signal<Array<{ type: 'command' | 'response'; text: string }>>([]);
  readonly history = this._history.asReadonly();

  private readonly _commandHistory = signal<string[]>([]);
  private historyIndex = -1;
  private welcomeMessageShown = false;

  readonly containerClass = computed(
    () => `bg-surface-950 text-surface-0 rounded-lg font-mono text-sm p-3 overflow-y-auto ${this.styleClass()}`,
  );

  constructor() {
    effect(() => {
      const welcome = this.welcomeMessage();
      // input() isn't populated yet at field-initializer time, so seed the
      // welcome message here instead, once, the first time it becomes available.
      if (welcome && !this.welcomeMessageShown) {
        this.welcomeMessageShown = true;
        this._history.update(h => [{ type: 'response', text: welcome }, ...h]);
      }
    });
    effect(() => {
      this.history();
      const el = this.scrollContainer()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  onCurrentInput(v: string): void {
    this._current.set(v);
  }

  submit(): void {
    const command = this.current().trim();
    if (!command) return;
    this._history.update(h => [...h, { type: 'command', text: command }]);
    this._commandHistory.update(h => [...h, command]);
    this.historyIndex = this._commandHistory().length;
    this.onCommand.emit({ command });
    this._current.set('');
  }

  recallPrevious(event: Event): void {
    const cmds = this._commandHistory();
    if (!cmds.length) return;
    event.preventDefault();
    this.historyIndex = Math.max(0, this.historyIndex - 1);
    this._current.set(cmds[this.historyIndex] ?? '');
  }

  recallNext(event: Event): void {
    const cmds = this._commandHistory();
    if (!cmds.length) return;
    event.preventDefault();
    this.historyIndex = Math.min(cmds.length, this.historyIndex + 1);
    this._current.set(this.historyIndex >= cmds.length ? '' : cmds[this.historyIndex]);
  }

  respond(text: string): void {
    this._history.update(h => [...h, { type: 'response', text }]);
  }

  clear(): void {
    this._history.set([]);
  }
}
