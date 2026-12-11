import { signal, Service } from '@angular/core';

@Service({ autoProvided: false })
export class TabsContext {
  private readonly _active = signal<string | number>(0);
  readonly active = this._active.asReadonly();
  private readonly _scrollable = signal(false);
  readonly scrollable = this._scrollable.asReadonly();

  setActive(v: string | number): void {
    this._active.set(v);
  }

  setScrollable(v: boolean): void {
    this._scrollable.set(v);
  }
}
