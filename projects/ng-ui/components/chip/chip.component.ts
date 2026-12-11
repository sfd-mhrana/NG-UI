import { booleanAttribute, Component, computed, effect, input, output, signal } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-chip',
  imports: [UiIconComponent],
  host: {
    class: 'block',
    '[style.display]': "visible() ? null : 'none'",
    '[attr.aria-label]': 'label() || null',
  },
  template: `
    <div [class]="classes()" [style]="style()">
      @if (image() && !imageLoadFailed()) {
        <img
          [src]="image()"
          [alt]="alt() || label()"
          class="w-6 h-6 -ml-1 rounded-full object-cover"
          (error)="onImgError($event)"
        />
      } @else if (icon()) {
        <ui-icon [name]="icon()" class="text-xs text-(--f-text-muted-color)"></ui-icon>
      }
      @if (label()) { <span class="font-medium text-xs">{{ label() }}</span> }
      <ng-content></ng-content>
      @if (removable()) {
        <button
          type="button"
          [disabled]="disabled()"
          aria-label="Remove"
          class="ml-0.5 -mr-0.5 w-4 h-4 flex items-center justify-center rounded-full hover:bg-(--f-content-border-color) text-(--f-text-muted-color) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          (click)="onRemoveClick($event)"
          (keydown)="onKeydown($event)"
        >
          <ui-icon [name]="removeIcon() || 'times'" class="text-[9px]"></ui-icon>
        </button>
      }
    </div>
  `,
})
export class ChipComponent {
  readonly label = input<string>('');
  readonly icon = input<string>('');
  readonly image = input<string>('');
  readonly alt = input<string>('');
  readonly removable = input(false, { transform: booleanAttribute });
  readonly removeIcon = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onRemove = output<MouseEvent>();
  readonly onImageError = output<Event>();

  private readonly _visible = signal(true);
  readonly visible = this._visible.asReadonly();

  private readonly _imageLoadFailed = signal(false);
  readonly imageLoadFailed = this._imageLoadFailed.asReadonly();

  constructor() {
    blockClicksWhileDisabled(this.disabled);
    effect(() => {
      this.image();
      this._imageLoadFailed.set(false);
    });
  }

  readonly classes = computed(
    () =>
      `inline-flex items-center gap-2 px-3 py-2 rounded-full bg-(--f-content-hover-background) text-(--f-text-color) text-sm transition-colors duration-[var(--f-transition-duration)] ${this.styleClass()}`,
  );

  onImgError(event: Event): void {
    this._imageLoadFailed.set(true);
    this.onImageError.emit(event);
  }

  onRemoveClick(event: MouseEvent): void {
    if (this.disabled()) return;
    this._visible.set(false);
    this.onRemove.emit(event);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) return;
    if (event.key === 'Enter' || event.key === 'Backspace') {
      this._visible.set(false);
      this.onRemove.emit(event as unknown as MouseEvent);
    }
  }
}
