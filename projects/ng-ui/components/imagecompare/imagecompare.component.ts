import { Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';

const KEYBOARD_STEP = 2;

@Component({
  selector: 'f-imagecompare',
  imports: [UiIconComponent],
  host: { '[class]': 'hostClass()' },
  template: `
    <div
      class="relative w-full overflow-hidden rounded-lg select-none cursor-ew-resize"
      [style]="style()"
      [style.height]="height()"
      (mousedown)="onDown($event)"
      (touchstart)="onTouchDown($event)"
    >
      <img [src]="imageAfterSrc()" [alt]="altAfter()" class="absolute inset-0 w-full h-full object-cover" draggable="false" />
      <div class="absolute inset-0 overflow-hidden" [style.width.%]="position()">
        <img [src]="imageBeforeSrc()" [alt]="altBefore()" class="h-full object-cover" [style.width]="containerWidth()" draggable="false" />
      </div>
      <div
        class="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg"
        [style.left.%]="position()"
      >
        <div
          #handle
          role="slider"
          tabindex="0"
          [attr.aria-label]="ariaLabel() || 'Image comparison slider'"
          aria-orientation="horizontal"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="Math.round(position())"
          class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-lg flex items-center justify-center cursor-ew-resize focus:outline-none focus-visible:ring-focus"
          (keydown)="onKeydown($event)"
          (mousedown)="$event.stopPropagation(); onDown($event)"
          (touchstart)="$event.stopPropagation(); onTouchDown($event)"
        >
          <ui-icon name="move-horizontal" class="text-xs text-surface-900"></ui-icon>
        </div>
      </div>
    </div>
  `,
})
export class ImageCompareComponent {
  protected readonly Math = Math;

  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  readonly imageBeforeSrc = input<string>('');
  readonly imageAfterSrc = input<string>('');
  readonly altBefore = input<string>('');
  readonly altAfter = input<string>('');
  readonly height = input<string>('20rem');
  readonly ariaLabel = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly hostClass = computed(() => `block ${this.styleClass()}`.trim());

  private readonly _position = signal(50);
  readonly position = this._position.asReadonly();
  private readonly _containerWidth = signal('100%');
  readonly containerWidth = this._containerWidth.asReadonly();

  private activeCleanup: (() => void) | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.activeCleanup?.());
  }

  onDown(e: MouseEvent): void {
    e.preventDefault();
    const rect = this._el.nativeElement.querySelector('div')!.getBoundingClientRect();
    this._containerWidth.set(`${rect.width}px`);
    this.updatePosition(e.clientX, rect);
    const onMove = (ev: MouseEvent) => this.updatePosition(ev.clientX, rect);
    const onUp = () => {
      this.activeCleanup = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    this.activeCleanup = onUp;
  }

  onTouchDown(e: TouchEvent): void {
    const touch = e.touches[0];
    if (!touch) return;
    const rect = this._el.nativeElement.querySelector('div')!.getBoundingClientRect();
    this._containerWidth.set(`${rect.width}px`);
    this.updatePosition(touch.clientX, rect);
    const onMove = (ev: TouchEvent) => {
      if (ev.touches[0]) this.updatePosition(ev.touches[0].clientX, rect);
    };
    const onEnd = () => {
      this.activeCleanup = null;
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };
    document.addEventListener('touchmove', onMove);
    document.addEventListener('touchend', onEnd);
    this.activeCleanup = onEnd;
  }

  onKeydown(event: KeyboardEvent): void {
    let handled = true;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        this._position.update(p => Math.max(0, p - KEYBOARD_STEP));
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        this._position.update(p => Math.min(100, p + KEYBOARD_STEP));
        break;
      case 'Home':
        this._position.set(0);
        break;
      case 'End':
        this._position.set(100);
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  }

  private updatePosition(clientX: number, rect: DOMRect): void {
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    this._position.set(pct);
  }
}
