import { signal, Service } from '@angular/core';

export interface UiConfirmation {
  message?: string;
  header?: string;
  icon?: string;
  acceptLabel?: string;
  rejectLabel?: string;
  acceptIcon?: string;
  rejectIcon?: string;
  acceptButtonStyleClass?: string;
  rejectButtonStyleClass?: string;
  closeOnEscape?: boolean;
  closable?: boolean;
  acceptVisible?: boolean;
  rejectVisible?: boolean;
  accept?: () => void;
  reject?: () => void;
  key?: string;
  target?: EventTarget | null;
}

@Service()
export class ConfirmationService {
  private readonly _confirmation = signal<UiConfirmation | null>(null);
  readonly confirmation = this._confirmation.asReadonly();

  confirm(options: UiConfirmation): void {
    this._confirmation.set(options);
  }

  close(): void {
    this._confirmation.set(null);
  }
}
