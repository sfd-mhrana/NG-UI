import { Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { MenuItem } from '../../interfaces/menu-item';

export type DockPosition = 'bottom' | 'top' | 'left' | 'right';

@Component({
  selector: 'f-dock',
  imports: [UiIconComponent],
  host: { '[class]': 'hostClass()' },
  template: `
    <div [class]="containerClass()">
      <div
        #list
        class="contents"
        role="menu"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-orientation]="orientation()"
        (keydown)="onListKeydown($event)"
      >
        @for (item of model(); track $index) {
          @if (item.visible !== false) {
            <button
              type="button"
              role="menuitem"
              class="flex items-center justify-center w-11 h-11 rounded-xl transition-all duration-150 hover:bg-(--f-content-hover-background) cursor-pointer disabled:cursor-default disabled:pointer-events-none"
              [class]="originClass()"
              [style.transform]="'scale(' + itemScale($index) + ')'"
              [class.opacity-60]="item.disabled"
              [disabled]="item.disabled"
              [attr.title]="item.label"
              [attr.aria-label]="item.label || null"
              [attr.aria-disabled]="item.disabled || null"
              (mouseenter)="onHover($index)"
              (mouseleave)="onHoverLeave()"
              (focus)="onHover($index)"
              (blur)="onHoverLeave()"
              (click)="onItemClick($event, item)"
            >
              <ui-icon [name]="item.icon || 'app-window'" class="text-xl"></ui-icon>
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class DockComponent {
  readonly model = input<MenuItem[]>([]);
  readonly position = input<DockPosition>('bottom');
  readonly ariaLabel = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly _list = viewChild<ElementRef<HTMLElement>>('list');

  private readonly _hoveredIndex = signal<number | null>(null);
  readonly hoveredIndex = this._hoveredIndex.asReadonly();

  readonly hostClass = computed(() => `inline-flex ${this.styleClass()}`);

  readonly orientation = computed(() => (this.position() === 'left' || this.position() === 'right' ? 'vertical' : 'horizontal'));

  readonly containerClass = computed(() => {
    const base = `flex px-3 py-2 bg-(--f-content-background)/80 backdrop-blur-md border border-(--f-content-border-color) rounded-2xl shadow-lg ${this.styleClass()}`;
    const dirMap: Record<DockPosition, string> = {
      bottom: `${base} flex-row items-end gap-1`,
      top: `${base} flex-row items-start gap-1`,
      left: `${base} flex-col items-start gap-1`,
      right: `${base} flex-col items-end gap-1`,
    };
    return dirMap[this.position()];
  });

  readonly originClass = computed(() => {
    const originMap: Record<DockPosition, string> = {
      bottom: 'origin-bottom',
      top: 'origin-top',
      left: 'origin-left',
      right: 'origin-right',
    };
    return originMap[this.position()];
  });

  itemScale(i: number): number {
    const h = this.hoveredIndex();
    if (h === null) return 1;
    const distance = Math.abs(h - i);
    if (distance === 0) return 1.5;
    if (distance === 1) return 1.25;
    if (distance === 2) return 1.1;
    return 1;
  }

  onHover(i: number): void {
    this._hoveredIndex.set(i);
  }

  onHoverLeave(): void {
    this._hoveredIndex.set(null);
  }

  onItemClick(e: Event, item: MenuItem): void {
    if (item.disabled) return;
    item.command?.({ originalEvent: e, item });
  }

  onListKeydown(event: KeyboardEvent): void {
    const buttons = this.itemButtons();
    if (!buttons.length) return;
    const horizontal = this.position() === 'top' || this.position() === 'bottom';
    const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
    const prevKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const current = buttons.indexOf(document.activeElement as HTMLElement);

    switch (event.key) {
      case nextKey:
        event.preventDefault();
        buttons[(current + 1 + buttons.length) % buttons.length]?.focus();
        break;
      case prevKey:
        event.preventDefault();
        buttons[(current - 1 + buttons.length) % buttons.length]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        buttons[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        buttons[buttons.length - 1]?.focus();
        break;
    }
  }

  private itemButtons(): HTMLElement[] {
    return Array.from(this._list()?.nativeElement.querySelectorAll<HTMLElement>('button[role="menuitem"]') ?? []);
  }
}
