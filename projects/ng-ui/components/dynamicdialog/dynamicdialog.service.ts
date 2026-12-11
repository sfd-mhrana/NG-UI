import { inject, InjectionToken, Type, signal, Service } from '@angular/core';
import { Subject } from 'rxjs';
import { OverlayStackService } from '../../services/overlay-stack.service';

export interface DynamicDialogConfig<T = unknown> {
  header?: string;
  width?: string;
  height?: string;
  style?: Record<string, string> | null;
  styleClass?: string;
  closable?: boolean;
  closeOnEscape?: boolean;
  modal?: boolean;
  dismissableMask?: boolean;
  footer?: Type<unknown>;
  data?: T;
}

export class DynamicDialogRef<R = unknown> {
  private readonly _onClose = new Subject<R | undefined>();
  readonly onClose = this._onClose.asObservable();
  private _closed = false;

  constructor(private readonly _closeFn: (result?: R) => void) {}

  close(result?: R): void {
    if (this._closed) return;
    this._closed = true;
    this._onClose.next(result);
    this._onClose.complete();
    this._closeFn(result);
  }
}

export const DYNAMIC_DIALOG_DATA = new InjectionToken<unknown>('DYNAMIC_DIALOG_DATA');
export const DYNAMIC_DIALOG_REF = new InjectionToken<DynamicDialogRef>('DYNAMIC_DIALOG_REF');

export interface DynamicDialogState {
  id: number;
  component: Type<unknown>;
  config: DynamicDialogConfig;
  ref: DynamicDialogRef<unknown>;
  zIndex: number;
}

@Service()
export class DynamicDialogService {
  private static idCounter = 0;

  private readonly _overlayStack = inject(OverlayStackService);
  private readonly _states = signal<DynamicDialogState[]>([]);
  readonly states = this._states.asReadonly();

  open<T = unknown, R = unknown>(component: Type<T>, config: DynamicDialogConfig = {}): DynamicDialogRef<R> {
    const id = ++DynamicDialogService.idCounter;
    const zIndex = this._overlayStack.open();
    const isModal = config.modal !== false;
    if (isModal) this._overlayStack.lockScroll();
    const ref = new DynamicDialogRef<R>(() => {
      if (isModal) this._overlayStack.unlockScroll();
      this._states.update((list) => list.filter((s) => s.id !== id));
    });
    this._states.update((list) => [
      ...list,
      { id, component, config, ref: ref as DynamicDialogRef<unknown>, zIndex },
    ]);
    return ref;
  }

  closeTop(): void {
    const top = this._states()[this._states().length - 1];
    top?.ref.close();
  }
}
