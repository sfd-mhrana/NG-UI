import { Directive, ElementRef, inject, input, OnDestroy } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Directive({
  selector: '[fStyleClass]',
  host: { '(click)': 'onClick()' },
})
export class StyleClassDirective implements OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly doc = inject(DOCUMENT);

  readonly fStyleClass = input<string>('');
  readonly enterFromClass = input<string>('');
  readonly enterActiveClass = input<string>('');
  readonly enterToClass = input<string>('');
  readonly leaveFromClass = input<string>('');
  readonly leaveActiveClass = input<string>('');
  readonly leaveToClass = input<string>('');
  readonly hideOnOutsideClick = input(false);
  readonly toggleClass = input<string>('');

  private outsideClickListener: ((e: MouseEvent) => void) | null = null;

  onClick(): void {
    const target = this.resolveTarget();
    if (!target) return;

    const toggle = this.toggleClass();
    if (toggle) {
      toggle.split(' ').filter(Boolean).forEach(c => target.classList.toggle(c));
      return;
    }

    const enterFrom = this.enterFromClass() || 'hidden';
    const isHidden = enterFrom.split(' ').some(c => target.classList.contains(c));

    if (isHidden) {
      this.enter(target);
    } else {
      this.leave(target);
    }
  }

  ngOnDestroy(): void {
    this.unbindOutsideClick();
  }

  private enter(target: Element): void {
    const enterFrom = this.enterFromClass() || 'hidden';
    const enterActive = this.enterActiveClass();
    const enterTo = this.enterToClass();

    enterFrom.split(' ').filter(Boolean).forEach(c => target.classList.remove(c));

    if (enterActive) {
      enterActive.split(' ').filter(Boolean).forEach(c => target.classList.add(c));
      target.addEventListener('animationend', () => {
        enterActive.split(' ').filter(Boolean).forEach(c => target.classList.remove(c));
        if (enterTo) enterTo.split(' ').filter(Boolean).forEach(c => target.classList.add(c));
      }, { once: true });
    } else if (enterTo) {
      enterTo.split(' ').filter(Boolean).forEach(c => target.classList.add(c));
    }

    if (this.hideOnOutsideClick()) {
      setTimeout(() => this.bindOutsideClick(target), 0);
    }
  }

  private leave(target: Element): void {
    const leaveActive = this.leaveActiveClass();
    const leaveTo = this.leaveToClass() || 'hidden';

    if (leaveActive) {
      leaveActive.split(' ').filter(Boolean).forEach(c => target.classList.add(c));
      target.addEventListener('animationend', () => {
        leaveActive.split(' ').filter(Boolean).forEach(c => target.classList.remove(c));
        leaveTo.split(' ').filter(Boolean).forEach(c => target.classList.add(c));
      }, { once: true });
    } else {
      leaveTo.split(' ').filter(Boolean).forEach(c => target.classList.add(c));
    }

    this.unbindOutsideClick();
  }

  private bindOutsideClick(target: Element): void {
    this.unbindOutsideClick();
    this.outsideClickListener = (e: MouseEvent) => {
      const clicked = e.target as Node;
      if (!this.el.nativeElement.contains(clicked) && !target.contains(clicked)) {
        this.leave(target);
      }
    };
    this.doc.addEventListener('click', this.outsideClickListener);
  }

  private unbindOutsideClick(): void {
    if (this.outsideClickListener) {
      this.doc.removeEventListener('click', this.outsideClickListener);
      this.outsideClickListener = null;
    }
  }

  private resolveTarget(): Element | null {
    const selector = this.fStyleClass();
    if (!selector) return null;
    const el = this.el.nativeElement;
    if (selector === '@self') return el;
    if (selector === '@next') return el.nextElementSibling;
    if (selector === '@prev') return el.previousElementSibling;
    if (selector === '@parent') return el.parentElement;
    if (selector === '@grandparent') return el.parentElement?.parentElement ?? null;
    return this.doc.querySelector(selector);
  }
}
