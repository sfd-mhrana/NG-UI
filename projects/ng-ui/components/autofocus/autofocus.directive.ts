import { isPlatformBrowser } from '@angular/common';
import { booleanAttribute, Directive, effect, ElementRef, inject, input, PLATFORM_ID } from '@angular/core';

@Directive({ selector: '[fAutoFocus]' })
export class AutoFocusDirective {
  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _platformId = inject(PLATFORM_ID);

  readonly fAutoFocus = input(true, { transform: booleanAttribute });

  constructor() {
    // effect() (not ngAfterViewInit) so an element that starts hidden
    // (e.g. behind an @if) still gets focused once fAutoFocus becomes true.
    effect(() => {
      if (this.fAutoFocus() && isPlatformBrowser(this._platformId)) {
        queueMicrotask(() => this._el.nativeElement.focus());
      }
    });
  }
}
