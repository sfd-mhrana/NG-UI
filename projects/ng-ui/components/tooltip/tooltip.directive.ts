import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  PLATFORM_ID,
  Renderer2,
} from '@angular/core';

let nextTooltipId = 0;

@Directive({
  selector: '[fTooltip]',
  host: {
    '(mouseenter)': 'onMouseEnter()',
    '(mouseleave)': 'onMouseLeave($event)',
    '(focus)': 'onFocus()',
    '(blur)': 'scheduleHide()',
    '(click)': 'onClick()',
  },
})
export class TooltipDirective implements OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  private readonly platformId = inject(PLATFORM_ID);

  readonly fTooltip = input<string>('');
  readonly tooltipPosition = input<'top' | 'bottom' | 'left' | 'right'>('top');
  readonly positionStyle = input<'fixed' | 'absolute'>('fixed');
  readonly tooltipStyleClass = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly tooltipEvent = input<'hover' | 'focus' | 'both'>('hover');
  readonly showDelay = input(0, { transform: numberAttribute });
  readonly hideDelay = input(0, { transform: numberAttribute });
  readonly life = input(0, { transform: numberAttribute });
  readonly autoHide = input(true, { transform: booleanAttribute });
  readonly positionTop = input(0, { transform: numberAttribute });
  readonly positionLeft = input(0, { transform: numberAttribute });
  // `escape` is accepted for PrimeNG API parity but content is always
  // rendered as text — raw HTML injection is intentionally unsupported.
  readonly escape = input(true, { transform: booleanAttribute });

  private readonly id = `f-tooltip-${nextTooltipId++}`;
  private tip: HTMLElement | null = null;
  private tipLeaveListener: (() => void) | null = null;
  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private lifeTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly onScrollOrResize = (): void => this.hide();

  onFocus(): void {
    if (this.tooltipEvent() === 'hover') return;
    this.scheduleShow();
  }

  onMouseEnter(): void {
    if (this.tooltipEvent() === 'focus') return;
    this.scheduleShow();
  }

  onMouseLeave(event: MouseEvent): void {
    if (this.tooltipEvent() === 'focus') return;
    if (!this.autoHide() && this.tip) {
      const related = event.relatedTarget as Node | null;
      if (related && this.tip.contains(related)) return;
    }
    this.scheduleHide();
  }

  onClick(): void {
    if (this.tooltipEvent() === 'focus') return;
    this.hide();
  }

  scheduleShow(): void {
    if (this.hideTimer) { clearTimeout(this.hideTimer); this.hideTimer = null; }
    if (this.showTimer) clearTimeout(this.showTimer);
    const delay = this.showDelay();
    if (delay > 0) {
      this.showTimer = setTimeout(() => this.show(), delay);
    } else {
      this.show();
    }
  }

  scheduleHide(): void {
    if (this.showTimer) { clearTimeout(this.showTimer); this.showTimer = null; }
    if (this.hideTimer) clearTimeout(this.hideTimer);
    const delay = this.hideDelay();
    if (delay > 0) {
      this.hideTimer = setTimeout(() => this.hide(), delay);
    } else {
      this.hide();
    }
  }

  show(): void {
    if (!isPlatformBrowser(this.platformId) || !this.fTooltip() || this.disabled() || this.tip) return;
    this.tip = this.renderer.createElement('div');
    this.renderer.setAttribute(this.tip, 'id', this.id);
    this.renderer.setAttribute(this.tip, 'role', 'tooltip');
    this.renderer.setProperty(this.tip, 'textContent', this.fTooltip());
    if (this.tooltipStyleClass()) {
      for (const cls of this.tooltipStyleClass().split(/\s+/).filter(Boolean)) {
        this.renderer.addClass(this.tip, cls);
      }
    }
    this.renderer.setStyle(this.tip, 'position', this.positionStyle());
    this.renderer.setStyle(this.tip, 'zIndex', '9999');
    this.renderer.setStyle(this.tip, 'padding', '4px 10px');
    this.renderer.setStyle(this.tip, 'background', 'var(--f-tooltip-background, rgba(15, 23, 42, 0.85))');
    this.renderer.setStyle(this.tip, 'backdropFilter', 'blur(4px)');
    this.renderer.setStyle(this.tip, 'color', 'var(--f-tooltip-color, #f8fafc)');
    this.renderer.setStyle(this.tip, 'borderRadius', '6px');
    this.renderer.setStyle(this.tip, 'fontSize', '11px');
    this.renderer.setStyle(this.tip, 'fontWeight', '500');
    this.renderer.setStyle(this.tip, 'letterSpacing', '0.01em');
    this.renderer.setStyle(this.tip, 'lineHeight', '1.5');
    this.renderer.setStyle(this.tip, 'pointerEvents', this.autoHide() ? 'none' : 'auto');
    this.renderer.setStyle(this.tip, 'whiteSpace', 'nowrap');
    this.renderer.setStyle(this.tip, 'boxShadow', '0 2px 8px rgba(0,0,0,0.15)');
    this.renderer.appendChild(document.body, this.tip);

    if (!this.autoHide()) {
      this.tipLeaveListener = this.renderer.listen(this.tip, 'mouseleave', () => this.scheduleHide());
    }

    this.renderer.setAttribute(this.el.nativeElement, 'aria-describedby', this.id);
    this.position();
    window.addEventListener('scroll', this.onScrollOrResize, true);
    window.addEventListener('resize', this.onScrollOrResize);

    const life = this.life();
    if (life > 0) {
      this.lifeTimer = setTimeout(() => this.hide(), life);
    }
  }

  hide(): void {
    if (this.showTimer) { clearTimeout(this.showTimer); this.showTimer = null; }
    if (this.hideTimer) { clearTimeout(this.hideTimer); this.hideTimer = null; }
    if (this.lifeTimer) { clearTimeout(this.lifeTimer); this.lifeTimer = null; }
    if (this.tip && isPlatformBrowser(this.platformId)) {
      if (this.tipLeaveListener) { this.tipLeaveListener(); this.tipLeaveListener = null; }
      this.renderer.removeChild(document.body, this.tip);
      this.tip = null;
      this.renderer.removeAttribute(this.el.nativeElement, 'aria-describedby');
      window.removeEventListener('scroll', this.onScrollOrResize, true);
      window.removeEventListener('resize', this.onScrollOrResize);
    }
  }

  private position(): void {
    if (!this.tip) return;
    const rect = this.el.nativeElement.getBoundingClientRect();
    const tw = this.tip.offsetWidth;
    const th = this.tip.offsetHeight;
    const gap = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const compute = (pos: 'top' | 'bottom' | 'left' | 'right') => {
      switch (pos) {
        case 'top':    return { top: rect.top - th - gap, left: rect.left + rect.width / 2 - tw / 2 };
        case 'bottom': return { top: rect.bottom + gap, left: rect.left + rect.width / 2 - tw / 2 };
        case 'left':   return { top: rect.top + rect.height / 2 - th / 2, left: rect.left - tw - gap };
        case 'right':  return { top: rect.top + rect.height / 2 - th / 2, left: rect.right + gap };
      }
    };
    const opposite: Record<'top' | 'bottom' | 'left' | 'right', 'top' | 'bottom' | 'left' | 'right'> = {
      top: 'bottom', bottom: 'top', left: 'right', right: 'left',
    };
    const overflows = (c: { top: number; left: number }): boolean =>
      c.top < 0 || c.left < 0 || c.top + th > vh || c.left + tw > vw;

    const pos = this.tooltipPosition();
    let coords = compute(pos);
    if (overflows(coords)) {
      const flipped = compute(opposite[pos]);
      if (!overflows(flipped)) coords = flipped;
    }

    let top = coords.top;
    let left = coords.left;
    if (this.positionStyle() === 'absolute') {
      top += window.scrollY;
      left += window.scrollX;
    }
    top += this.positionTop();
    left += this.positionLeft();

    left = Math.max(8, Math.min(left, vw - tw - 8));
    top = Math.max(8, Math.min(top, vh - th - 8));

    this.renderer.setStyle(this.tip, 'top', `${top}px`);
    this.renderer.setStyle(this.tip, 'left', `${left}px`);
  }

  ngOnDestroy(): void { this.hide(); }
}
