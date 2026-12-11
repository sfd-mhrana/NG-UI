import { Component, computed, input } from '@angular/core';

export type SkeletonShape = 'rectangle' | 'circle';
export type SkeletonAnimation = 'wave' | 'none';

@Component({
  selector: 'f-skeleton',
  styles: [`
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
    .skeleton-shimmer {
      background: linear-gradient(90deg, var(--f-content-border-color) 25%, var(--f-content-hover-background) 50%, var(--f-content-border-color) 75%);
      background-size: 200% 100%;
    }
    .skeleton-shimmer.skeleton-animate-wave { animation: shimmer 1.6s ease-in-out infinite; }
  `],
  host: { class: 'block', '[attr.aria-hidden]': 'true' },
  template: `<div [style]="hostStyle()" [class]="hostClass()"></div>`,
})
export class SkeletonComponent {
  readonly width = input<string>('100%');
  readonly height = input<string>('1rem');
  readonly size = input<string>('');
  readonly borderRadius = input<string>('');
  readonly shape = input<SkeletonShape>('rectangle');
  readonly animation = input<SkeletonAnimation>('wave');
  readonly styleClass = input<string>('');

  readonly hostClass = computed(() => `skeleton-shimmer ${this.animation() === 'wave' ? 'skeleton-animate-wave' : ''} ${this.styleClass()}`);

  readonly hostStyle = computed(() => {
    const s = this.shape();
    const size = this.size();
    const w = size || this.width();
    const h = size || this.height();
    const br = this.borderRadius() || (s === 'circle' ? '50%' : 'var(--f-border-radius-md)');
    return { width: w, height: h, borderRadius: br, display: 'block' };
  });
}
