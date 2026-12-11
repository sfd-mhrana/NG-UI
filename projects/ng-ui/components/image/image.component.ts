import { booleanAttribute, Component, computed, contentChildren, inject, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { OverlayStackService } from '../../services/overlay-stack.service';

const ZOOM_STEP = 0.1;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 1.5;

@Component({
  selector: 'f-image',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: { '[class]': 'hostClass()', '(document:keydown.escape)': 'onEscape()' },
  styles: [`
    @keyframes image-preview-in { from { opacity: 0; } to { opacity: 1; } }
    .image-preview-overlay { animation: image-preview-in 0.15s ease-out; }
  `],
  template: `
    <div class="relative inline-block" [style]="style()">
      @if (!hasError()) {
        <img
          [src]="src()"
          [alt]="alt()"
          [style.width]="width()"
          [style.height]="height()"
          [attr.loading]="loading()"
          class="object-cover"
          [class.cursor-pointer]="preview()"
          (click)="preview() && open()"
          (load)="onLoad()"
          (error)="onImgError($event)"
        />
        @if (preview() && loaded()) {
          <button
            type="button"
            aria-label="Zoom image"
            class="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/40 text-white opacity-0 hover:opacity-100 transition-all duration-200 cursor-pointer"
            (click)="open()"
          >
            @if (indicatorTpl()) {
              <ng-container [ngTemplateOutlet]="indicatorTpl()!" />
            } @else {
              <ui-icon name="eye" class="text-lg"></ui-icon>
            }
          </button>
        }
        @if (!loaded()) {
          <div class="absolute inset-0 flex items-center justify-center bg-(--f-content-hover-background) rounded-md" [style.width]="width()" [style.height]="height()">
            <ui-icon name="loader-circle" [spin]="true" class="text-lg text-(--f-text-muted-color)"></ui-icon>
          </div>
        }
      } @else {
        <div
          class="flex flex-col items-center justify-center gap-1 bg-(--f-content-hover-background) text-(--f-text-muted-color) rounded-md"
          [style.width]="width() || '8rem'"
          [style.height]="height() || '8rem'"
        >
          <ui-icon name="image-off" class="text-lg"></ui-icon>
          <span class="text-xs">Failed to load</span>
        </div>
      }
    </div>

    @if (previewVisible()) {
      <div
        class="image-preview-overlay fixed inset-0 flex items-center justify-center bg-black/80 p-6"
        [style.z-index]="zIndex()"
        (click)="close()"
      >
        <div class="absolute top-4 left-4 flex items-center gap-1" (click)="$event.stopPropagation()">
          <button type="button" aria-label="Rotate left" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors" (click)="rotateLeft()">
            <ui-icon name="rotate-ccw" class="text-base"></ui-icon>
          </button>
          <button type="button" aria-label="Rotate right" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors" (click)="rotateRight()">
            <ui-icon name="rotate-cw" class="text-base"></ui-icon>
          </button>
          <button type="button" aria-label="Zoom out" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors disabled:cursor-default disabled:opacity-40 disabled:pointer-events-none" [disabled]="zoomOutDisabled()" (click)="zoomOut()">
            <ui-icon name="zoom-out" class="text-base"></ui-icon>
          </button>
          <button type="button" aria-label="Zoom in" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors disabled:cursor-default disabled:opacity-40 disabled:pointer-events-none" [disabled]="zoomInDisabled()" (click)="zoomIn()">
            <ui-icon name="zoom-in" class="text-base"></ui-icon>
          </button>
        </div>
        <button
          type="button"
          aria-label="Close"
          class="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
          (click)="close()"
        >
          <ui-icon name="times" class="text-base"></ui-icon>
        </button>
        <img
          [src]="src()"
          [alt]="alt()"
          class="max-w-full max-h-full object-contain transition-transform duration-200"
          [style.transform]="previewTransform()"
          (click)="$event.stopPropagation()"
        />
      </div>
    }
  `,
})
export class ImageComponent {
  readonly src = input<string>('');
  readonly alt = input<string>('');
  readonly width = input<string>('');
  readonly height = input<string>('');
  readonly preview = input(false, { transform: booleanAttribute });
  readonly loading = input<'lazy' | 'eager' | undefined>(undefined);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onImageError = output<Event>();

  readonly hostClass = computed(() => `inline-block ${this.styleClass()}`.trim());

  private readonly fTemplates = contentChildren(FTemplateDirective);
  readonly indicatorTpl = computed(() => this.fTemplates().find(t => t.fTemplate() === 'indicator')?.templateRef ?? null);

  private readonly _overlayStack = inject(OverlayStackService);
  private readonly _previewVisible = signal(false);
  readonly previewVisible = this._previewVisible.asReadonly();
  private readonly _zIndex = signal<number | null>(null);
  readonly zIndex = this._zIndex.asReadonly();

  private readonly _loaded = signal(false);
  readonly loaded = this._loaded.asReadonly();
  private readonly _hasError = signal(false);
  readonly hasError = this._hasError.asReadonly();

  private readonly _rotate = signal(0);
  readonly rotate = this._rotate.asReadonly();
  private readonly _scale = signal(1);
  readonly scale = this._scale.asReadonly();

  readonly zoomInDisabled = computed(() => this._scale() + ZOOM_STEP > ZOOM_MAX);
  readonly zoomOutDisabled = computed(() => this._scale() - ZOOM_STEP < ZOOM_MIN);
  readonly previewTransform = computed(() => `rotate(${this._rotate()}deg) scale(${this._scale()})`);

  open(): void {
    if (this.hasError()) return;
    this._previewVisible.set(true);
    this._zIndex.set(this._overlayStack.open());
    this.onShow.emit();
  }

  close(): void {
    this._previewVisible.set(false);
    this._rotate.set(0);
    this._scale.set(1);
    this._zIndex.set(null);
    this.onHide.emit();
  }

  onEscape(): void {
    if (this.previewVisible()) this.close();
  }

  onLoad(): void {
    this._loaded.set(true);
    this._hasError.set(false);
  }

  onImgError(event: Event): void {
    this._hasError.set(true);
    this._loaded.set(true);
    this.onImageError.emit(event);
  }

  rotateLeft(): void { this._rotate.update(r => r - 90); }
  rotateRight(): void { this._rotate.update(r => r + 90); }
  zoomIn(): void { if (!this.zoomInDisabled()) this._scale.update(s => Math.min(ZOOM_MAX, s + ZOOM_STEP)); }
  zoomOut(): void { if (!this.zoomOutDisabled()) this._scale.update(s => Math.max(ZOOM_MIN, s - ZOOM_STEP)); }
}
