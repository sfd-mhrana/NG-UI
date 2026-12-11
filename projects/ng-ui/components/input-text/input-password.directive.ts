import { booleanAttribute, computed, Directive, effect, ElementRef, inject, input, signal } from '@angular/core';

@Directive({ selector: '[fInputPassword]', exportAs: 'fInputPassword' })
export class InputPasswordDirective {
  private readonly _el = inject(ElementRef<HTMLInputElement>);

  readonly mask = input(true, { transform: booleanAttribute });
  // When true, the directive owns visibility state (see visible()/toggle()) instead of `mask`.
  readonly toggleMask = input(false, { transform: booleanAttribute });

  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();

  private readonly _masked = computed(() => this.toggleMask() ? !this._visible() : this.mask());

  constructor() {
    effect(() => {
      this._el.nativeElement.type = this._masked() ? 'password' : 'text';
    });
  }

  toggle(): void { this._visible.update(v => !v); }
  show(): void { this._visible.set(true); }
  hide(): void { this._visible.set(false); }
}
