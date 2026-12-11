import { signal, Service } from '@angular/core';

export type UiMessageSeverity = 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast';

export interface UiMessage {
  id: string;
  severity: UiMessageSeverity;
  summary?: string;
  detail?: string;
  life?: number;
  sticky?: boolean;
  key?: string;
  closing?: boolean;
}

const REMOVE_ANIMATION_MS = 200;

export interface UiAddMessage {
  severity?: UiMessageSeverity;
  summary?: string;
  detail?: string;
  life?: number;
  sticky?: boolean;
  key?: string;
}

@Service()
export class MessageService {
  private readonly _messages = signal<UiMessage[]>([]);
  readonly messages = this._messages.asReadonly();

  add(message: UiAddMessage): void {
    const id = crypto.randomUUID();
    const entry: UiMessage = {
      id,
      severity: message.severity ?? 'info',
      summary: message.summary,
      detail: message.detail,
      life: message.life ?? 3000,
      sticky: message.sticky ?? false,
      key: message.key,
    };
    this._messages.update(list => [...list, entry]);

    if (!entry.sticky) {
      setTimeout(() => this.remove(id), entry.life);
    }
  }

  remove(id: string): void {
    const target = this._messages().find(m => m.id === id);
    if (!target || target.closing) return;
    this._messages.update(list => list.map(m => (m.id === id ? { ...m, closing: true } : m)));
    setTimeout(() => {
      this._messages.update(list => list.filter(m => m.id !== id));
    }, REMOVE_ANIMATION_MS);
  }

  clear(): void {
    this._messages.set([]);
  }
}
