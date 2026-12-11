import { Component, computed, input, numberAttribute } from '@angular/core';

@Component({
  selector: 'f-progressspinner',
  styles: [`
    @keyframes spinner-rotate { 100% { transform: rotate(360deg); } }
    @keyframes spinner-dash {
      0%   { stroke-dasharray: 1, 150; stroke-dashoffset: 0; }
      50%  { stroke-dasharray: 90, 150; stroke-dashoffset: -35; }
      100% { stroke-dasharray: 90, 150; stroke-dashoffset: -124; }
    }
    .spinner-svg  { animation-name: spinner-rotate; animation-timing-function: linear; animation-iteration-count: infinite; }
    .spinner-arc  { animation-name: spinner-dash; animation-timing-function: ease-in-out; animation-iteration-count: infinite; }
  `],
  host: {
    class: 'inline-block',
    role: 'progressbar',
    '[attr.aria-busy]': 'true',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
  template: `
    <div [class]="hostClass()" [style.width]="size() + 'px'" [style.height]="size() + 'px'">
      <svg class="spinner-svg" [style.animation-duration]="animationDuration()" [attr.width]="size()" [attr.height]="size()" viewBox="0 0 50 50">
        <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor"
          class="text-(--f-content-border-color)" [attr.stroke-width]="strokeWidth()" />
        <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor"
          class="text-primary spinner-arc" [style.animation-duration]="animationDuration()" [attr.stroke-width]="strokeWidth()"
          stroke-linecap="round" />
      </svg>
    </div>
  `,
})
export class ProgressSpinnerComponent {
  readonly size = input(40, { transform: numberAttribute });
  readonly strokeWidth = input(4, { transform: numberAttribute });
  readonly animationDuration = input<string>('2s');
  readonly styleClass = input<string>('');
  readonly ariaLabel = input<string>('');

  readonly hostClass = computed(() => `inline-flex items-center justify-center ${this.styleClass()}`);
}
