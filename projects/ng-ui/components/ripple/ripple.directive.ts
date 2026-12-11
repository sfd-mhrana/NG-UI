import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

interface PendingRipple {
  span: HTMLSpanElement;
  timeoutId: ReturnType<typeof setTimeout>;
}

@Directive({
  selector: '[fRipple]',
  host: {
    style: 'position: relative; overflow: hidden;',
    '(mousedown)': 'onMouseDown($event)',
  },
})
export class RippleDirective {
  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _destroyRef = inject(DestroyRef);

  private readonly _pending: PendingRipple[] = [];

  constructor() {
    this._destroyRef.onDestroy(() => {
      for (const { span, timeoutId } of this._pending) {
        clearTimeout(timeoutId);
        span.remove();
      }
      this._pending.length = 0;
    });
  }

  onMouseDown(e: MouseEvent): void {
    const el = this._el.nativeElement;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    span.setAttribute('role', 'presentation');
    span.style.cssText = `
      position: absolute;
      border-radius: 50%;
      pointer-events: none;
      background: currentColor;
      opacity: 0.25;
      transform: scale(0);
      width: ${size}px;
      height: ${size}px;
      left: ${e.clientX - rect.left - size / 2}px;
      top: ${e.clientY - rect.top - size / 2}px;
      transition: transform 0.4s ease-out, opacity 0.6s ease-out;
    `;
    el.appendChild(span);
    requestAnimationFrame(() => {
      span.style.transform = 'scale(1)';
      span.style.opacity = '0';
    });

    const pending: PendingRipple = {
      span,
      timeoutId: setTimeout(() => {
        span.remove();
        const idx = this._pending.indexOf(pending);
        if (idx !== -1) this._pending.splice(idx, 1);
      }, 600),
    };
    this._pending.push(pending);
  }
}
