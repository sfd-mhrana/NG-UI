import { signal, Service } from '@angular/core';

@Service({ autoProvided: false })
export class AccordionContext {
  private static idCounter = 0;
  readonly id = `f-accordion-${AccordionContext.idCounter++}`;

  private readonly _values = signal<(string | number)[]>([]);
  readonly values = this._values.asReadonly();
  private readonly _multiple = signal(false);
  readonly multiple = this._multiple.asReadonly();

  // Delegates the actual value mutation up to the owning AccordionComponent so
  // that `value` (a model()) stays the single source of truth — this signal is
  // a read-only projection of it, kept in sync via setValues().
  private _toggleFn: (v: string | number) => void = (v) =>
    this.setValues(this._values().includes(v) ? [] : [v]);

  isOpen(v: string | number): boolean {
    return this._values().includes(v);
  }

  toggle(v: string | number): void {
    this._toggleFn(v);
  }

  setToggleFn(fn: (v: string | number) => void): void {
    this._toggleFn = fn;
  }

  setValues(vals: (string | number)[]): void {
    this._values.set(vals);
  }

  setMultiple(v: boolean): void {
    this._multiple.set(v);
  }
}

@Service({ autoProvided: false })
export class AccordionPanelCtx {
  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();
  private readonly _disabled = signal(false);
  readonly disabled = this._disabled.asReadonly();
  private readonly _value = signal<string | number>('');
  readonly value = this._value.asReadonly();

  private _toggleFn: () => void = () => this._open.update(v => !v);

  setToggleFn(fn: () => void): void { this._toggleFn = fn; }
  toggle(): void {
    if (this._disabled()) return;
    this._toggleFn();
  }
  setOpen(v: boolean): void { this._open.set(v); }
  setDisabled(v: boolean): void { this._disabled.set(v); }
  setValue(v: string | number): void { this._value.set(v); }
}
