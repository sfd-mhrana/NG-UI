import { Directive, ElementRef, inject } from '@angular/core';

/** On hover, shows the element's full text as its native tooltip, but only while the text is cut off (e.g. by `truncate`). */
@Directive({
  selector: '[fOverflowTitle]',
  host: { '(mouseenter)': 'sync()' },
})
export class OverflowTitleDirective {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  sync(): void {
    const el = this.el.nativeElement;
    const text = el.textContent?.trim() ?? '';
    if (text && el.scrollWidth > el.clientWidth) el.title = text;
    else el.removeAttribute('title');
  }
}
