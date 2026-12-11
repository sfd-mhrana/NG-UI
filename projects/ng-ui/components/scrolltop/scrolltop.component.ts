import { isPlatformBrowser } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';

@Component({
  selector: 'f-scrolltop',
  imports: [UiIconComponent],
  styles: [`
    .scrolltop-btn { transition: opacity var(--f-transition-duration, 0.2s) ease, transform var(--f-transition-duration, 0.2s) ease; }
  `],
  host: { class: 'block' },
  template: `
    <button
      type="button"
      [class]="buttonClass()"
      [style]="style()"
      [class.opacity-0]="!visible()"
      [class.scale-75]="!visible()"
      [class.pointer-events-none]="!visible()"
      [style.bottom.px]="20"
      [style.right.px]="20"
      [attr.aria-label]="buttonAriaLabel()"
      [attr.tabindex]="visible() ? 0 : -1"
      (click)="scrollToTop()"
    >
      <ui-icon [name]="icon()" class="text-sm"></ui-icon>
    </button>
  `,
})
export class ScrollTopComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);

  readonly threshold = input<number>(400);
  readonly behavior = input<ScrollBehavior>('smooth');
  readonly target = input<'window' | 'parent'>('window');
  readonly icon = input<string>('arrow-up');
  readonly buttonAriaLabel = input<string>('Scroll to top');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();

  readonly buttonClass = computed(() => {
    const position = this.target() === 'parent' ? 'sticky' : 'fixed';
    return `scrolltop-btn ${position} z-50 w-10 h-10 rounded-full bg-primary text-primary-contrast shadow-lg flex items-center justify-center hover:bg-primary-emphasis focus:outline-none focus-visible:ring-focus cursor-pointer ${this.styleClass()}`;
  });

  constructor() {
    effect((onCleanup) => {
      if (!isPlatformBrowser(this.platformId)) return;
      const scrollEl = this.getScrollElement();
      const handler = (): void => this.onScroll();
      scrollEl.addEventListener('scroll', handler);
      onCleanup(() => scrollEl.removeEventListener('scroll', handler));
    });
  }

  private getScrollElement(): Window | HTMLElement {
    if (this.target() === 'parent') {
      return this.el.nativeElement.parentElement ?? window;
    }
    return window;
  }

  private getScrollTop(): number {
    const scrollEl = this.getScrollElement();
    return scrollEl === window ? window.scrollY : (scrollEl as HTMLElement).scrollTop;
  }

  onScroll(): void {
    this._visible.set(this.getScrollTop() > this.threshold());
  }

  scrollToTop(): void {
    const scrollEl = this.getScrollElement();
    if (scrollEl === window) {
      window.scrollTo({ top: 0, behavior: this.behavior() });
    } else {
      (scrollEl as HTMLElement).scrollTo({ top: 0, behavior: this.behavior() });
    }
  }
}
