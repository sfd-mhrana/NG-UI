import { Component, computed, effect, input, output, signal } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';

export type AvatarSize = 'small' | 'normal' | 'large' | 'xlarge';
export type AvatarShape = 'square' | 'circle';

@Component({
  selector: 'f-avatar',
  host: {
    class: 'block',
  },
  imports: [UiIconComponent],
  template: `
    <div
      [class]="classes()"
      [style.background-color]="!image() && color() ? color() : null"
      [attr.aria-label]="ariaLabel() || label() || null"
      [attr.aria-labelledby]="ariaLabelledBy() || null"
    >
      <ng-content />
      @if (image() && !imageLoadFailed()) {
        <img
          [src]="image()"
          [alt]="ariaLabel() || label()"
          class="w-full h-full object-cover"
          (error)="onImgError($event)"
        />
      } @else if (icon()) {
        <ui-icon [name]="icon()"></ui-icon>
      } @else {
        <span>{{ label() }}</span>
      }
    </div>
  `,
})
export class AvatarComponent {
  readonly label = input<string>('');
  readonly icon = input<string>('');
  readonly image = input<string>('');
  readonly shape = input<AvatarShape>('square');
  readonly size = input<AvatarSize>('normal');
  /** Overrides the default gradient with a solid background color (e.g. a per-user deterministic color). Ignored when `image` is set. */
  readonly color = input<string>('');
  readonly styleClass = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly ariaLabelledBy = input<string>('');

  readonly onImageError = output<Event>();

  private readonly _imageLoadFailed = signal(false);
  readonly imageLoadFailed = this._imageLoadFailed.asReadonly();

  constructor() {
    effect(() => {
      this.image();
      this._imageLoadFailed.set(false);
    });
  }

  onImgError(event: Event): void {
    this._imageLoadFailed.set(true);
    this.onImageError.emit(event);
  }

  readonly classes = computed(() => {
    const sizeMap: Record<AvatarSize, string> = {
      small: 'w-6 h-6 text-[10px]',
      normal: 'w-8 h-8 text-sm',
      large: 'w-12 h-12 text-base',
      xlarge: 'w-16 h-16 text-xl',
    };
    const shapeClass =
      this.shape() === 'circle' ? 'rounded-full' : 'rounded-lg';
    const hasImage = !!this.image() && !this.imageLoadFailed();
    const hasColor = !hasImage && !!this.color();
    const base = hasImage
      ? `inline-flex items-center justify-center overflow-hidden ring-2 ring-(--f-content-border-color) font-semibold`
      : hasColor
        ? `inline-flex items-center justify-center overflow-hidden text-white font-semibold ring-2 ring-primary/10`
        : `inline-flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary to-primary-emphasis text-primary-contrast font-semibold ring-2 ring-primary/10`;
    return `${base} ${sizeMap[this.size()]} ${shapeClass} ${this.styleClass()}`;
  });
}
