import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MenuItem } from '../../interfaces/menu-item';
import { UiIconComponent } from '../icon/ui-icon.component';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type SpeedDialDirection =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right';
export type SpeedDialType =
  | 'linear'
  | 'circle'
  | 'semi-circle'
  | 'quarter-circle';

const SEMI_CIRCLE_ARCS: Partial<Record<SpeedDialDirection, [number, number]>> =
  {
    up: [180, 360],
    down: [0, 180],
    left: [90, 270],
    right: [-90, 90],
  };

const QUARTER_CIRCLE_ARCS: Partial<
  Record<SpeedDialDirection, [number, number]>
> = {
  'up-left': [180, 270],
  'up-right': [270, 360],
  'down-left': [90, 180],
  'down-right': [0, 90],
};

@Component({
  selector: 'f-speeddial',
  imports: [UiIconComponent],
  host: {
    '[class]': 'hostClass()',
    '[style]': 'style()',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscapeKey()',
  },
  template: `
    <div
      [class]="containerClass()"
      [class.opacity-60]="disabled()"
      [class.pointer-events-none]="disabled()"
    >
      <div class="contents" role="menu" [attr.aria-label]="ariaLabel() || null">
        @if (visible()) {
          @for (item of model(); track $index) {
            <button
              type="button"
              role="menuitem"
              class="w-10 h-10 rounded-full bg-(--f-content-background) border border-(--f-content-border-color) shadow-md flex items-center justify-center hover:bg-(--f-content-hover-background) transition-all duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-default disabled:pointer-events-none"
              [class.opacity-60]="item.disabled"
              [style]="itemStyle($index)"
              [disabled]="item.disabled"
              [attr.title]="item.label"
              [attr.aria-label]="item.label || null"
              (click)="onItemClick($event, item)"
            >
              <ui-icon [name]="item.icon || 'circle'" class="text-sm"></ui-icon>
            </button>
          }
        }
      </div>
      <button
        #toggleButton
        type="button"
        class="w-12 h-12 rounded-full bg-primary text-primary-contrast shadow-lg flex items-center justify-center hover:bg-primary-emphasis transition-transform duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-default disabled:pointer-events-none"
        [class.rotate-45]="visible() && rotateAnimation() && !hideIcon()"
        [class.relative]="type() !== 'linear'"
        [class.z-10]="type() !== 'linear'"
        [disabled]="disabled()"
        [attr.aria-expanded]="visible()"
        [attr.aria-label]="ariaLabel() || null"
        aria-haspopup="menu"
        (click)="onToggleClick($event)"
      >
        <ui-icon [name]="buttonIcon()" class="text-base"></ui-icon>
      </button>
    </div>
    @if (mask() && visible()) {
      <div
        class="fixed inset-0 bg-(--f-mask-background)"
        [style.z-index]="maskZIndex()"
        (click)="hide()"
      ></div>
    }
  `,
})
export class SpeedDialComponent {
  readonly model = input<MenuItem[]>([]);
  readonly icon = input<string>('plus');
  readonly showIcon = input<string>('');
  readonly hideIcon = input<string>('');
  readonly direction = input<SpeedDialDirection>('up');
  readonly rotateAnimation = input(true, { transform: booleanAttribute });
  readonly type = input<SpeedDialType>('linear');
  readonly radius = input<number>(0);
  readonly transitionDelay = input<number>(30);
  readonly mask = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly hideOnClickOutside = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly visible = model(false);

  readonly onClick = output<MouseEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onVisibleChange = output<boolean>();

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  private readonly _el = inject(ElementRef);
  private readonly _overlayStack = inject(OverlayStackService);
  private readonly _toggleBtn =
    viewChild<ElementRef<HTMLButtonElement>>('toggleButton');
  private readonly _maskZIndex = signal<number | null>(null);
  readonly maskZIndex = this._maskZIndex.asReadonly();

  readonly hostClass = computed(
    () => `relative inline-flex ${this.styleClass()}`,
  );

  readonly effectiveRadius = computed(
    () => this.radius() || this.model().length * 20,
  );

  readonly buttonIcon = computed(() => {
    if (!this.visible() && this.showIcon()) return this.showIcon();
    if (this.visible() && this.hideIcon()) return this.hideIcon();
    return this.showIcon() || this.icon();
  });

  onDocumentClick(e: MouseEvent): void {
    if (
      this.visible() &&
      this.hideOnClickOutside() &&
      !this._el.nativeElement.contains(e.target)
    ) {
      this.hide();
    }
  }

  onEscapeKey(): void {
    if (!this.visible()) return;
    this.hide();
    this._toggleBtn()?.nativeElement.focus();
  }

  readonly containerClass = computed(() => {
    if (this.type() !== 'linear')
      return 'relative flex items-center justify-center';
    const dirMap: Record<SpeedDialDirection, string> = {
      up: 'flex flex-col-reverse items-center gap-2',
      down: 'flex flex-col items-center gap-2',
      left: 'flex flex-row-reverse items-center gap-2',
      right: 'flex flex-row items-center gap-2',
      'up-left': 'flex flex-col-reverse items-center gap-2',
      'up-right': 'flex flex-col-reverse items-center gap-2',
      'down-left': 'flex flex-col items-center gap-2',
      'down-right': 'flex flex-col items-center gap-2',
    };
    return dirMap[this.direction()];
  });

  itemStyle(i: number): Record<string, string> {
    const total = this.model().length;
    const delay = (this.visible() ? i : total - i - 1) * this.transitionDelay();
    const style: Record<string, string> = { 'transition-delay': `${delay}ms` };
    const type = this.type();
    if (type === 'linear') return style;

    const r = this.effectiveRadius();
    let deg: number;
    if (type === 'circle') {
      deg = total > 0 ? (360 / total) * i : 0;
    } else {
      const arcs =
        type === 'semi-circle' ? SEMI_CIRCLE_ARCS : QUARTER_CIRCLE_ARCS;
      const [startDeg, endDeg] = arcs[this.direction()] ?? [0, 180];
      const step = total > 1 ? (endDeg - startDeg) / (total - 1) : 0;
      deg = startDeg + step * i;
    }
    const rad = (deg * Math.PI) / 180;
    style['position'] = 'absolute';
    style['transform'] =
      `translate(${Math.cos(rad) * r}px, ${Math.sin(rad) * r}px)`;
    return style;
  }

  show(): void {
    if (this.visible() || this.disabled()) return;
    this.visible.set(true);
    if (this.mask()) this._maskZIndex.set(this._overlayStack.open());
    this.onVisibleChange.emit(true);
    this.onShow.emit();
  }

  hide(): void {
    if (!this.visible()) return;
    this.visible.set(false);
    this._maskZIndex.set(null);
    this.onVisibleChange.emit(false);
    this.onHide.emit();
  }

  toggle(): void {
    if (this.disabled()) return;
    this.visible() ? this.hide() : this.show();
  }

  onToggleClick(event: MouseEvent): void {
    this.onClick.emit(event);
    this.toggle();
  }

  onItemClick(e: Event, item: MenuItem): void {
    if (item.disabled) return;
    item.command?.({ originalEvent: e, item });
    this.hide();
  }
}
