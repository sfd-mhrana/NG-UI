import { isPlatformBrowser } from '@angular/common';
import { booleanAttribute, Directive, effect, ElementRef, inject, input, OnDestroy, PLATFORM_ID } from '@angular/core';

@Directive({ selector: '[fAnimateOnScroll]' })
export class AnimateOnScrollDirective implements OnDestroy {
  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _platformId = inject(PLATFORM_ID);

  readonly enterClass = input<string>('animate-fade-in');
  readonly leaveClass = input<string>('');
  readonly once = input(true);
  readonly threshold = input<number>(0.15);
  readonly rootMargin = input<string>('0px');
  readonly disabled = input(false, { transform: booleanAttribute });

  private _observer?: IntersectionObserver;

  constructor() {
    effect(() => {
      if (this.disabled()) {
        this._observer?.disconnect();
        this._observer = undefined;
        return;
      }
      if (!isPlatformBrowser(this._platformId) || this._observer) return;
      this._observe();
    });
  }

  private _observe(): void {
    const el = this._el.nativeElement;
    this._observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.classList.add(...this.enterClass().split(' ').filter(Boolean));
            if (this.leaveClass()) el.classList.remove(...this.leaveClass().split(' ').filter(Boolean));
            if (this.once()) {
              this._observer?.unobserve(el);
              this._observer = undefined;
            }
          } else if (!this.once()) {
            el.classList.remove(...this.enterClass().split(' ').filter(Boolean));
            if (this.leaveClass()) el.classList.add(...this.leaveClass().split(' ').filter(Boolean));
          }
        }
      },
      { threshold: this.threshold(), rootMargin: this.rootMargin() },
    );
    this._observer.observe(el);
  }

  ngOnDestroy(): void {
    this._observer?.disconnect();
  }
}
