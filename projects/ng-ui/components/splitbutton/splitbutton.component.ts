import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ButtonComponent, ButtonSeverity, computeButtonClasses } from '../button/button.component';
import { MenuItem } from '../../interfaces/menu-item';
import { overlayPosition } from '../shared/overlay-position';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-splitbutton',
  imports: [UiIconComponent, ButtonComponent],
  host: {
    class: 'inline-flex',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <div class="relative inline-flex" [class.opacity-60]="disabled()" [class.pointer-events-none]="disabled()">
      <div #group [class]="groupClass()">
        <f-button
          [label]="label()"
          [icon]="icon()"
          [iconPos]="iconPos()"
          [severity]="severity()"
          [loading]="loading()"
          [disabled]="disabled()"
          [rounded]="rounded()"
          [outlined]="outlined()"
          [text]="text()"
          [size]="size()"
          class="shrink-0"
          (onClick)="onClick.emit($event)"
        />
        <button
          #dropdownButton
          type="button"
          [disabled]="disabled() || loading()"
          [class]="dropdownClass()"
          (click)="toggleMenu($event)"
          (keydown)="onDropdownButtonKeydown($event)"
          [attr.aria-expanded]="open()"
          [attr.aria-label]="expandAriaLabel() || null"
          aria-haspopup="menu"
        >
          <ui-icon [name]="dropdownIcon() || 'chevron-down'" class="text-xs"></ui-icon>
        </button>
      </div>

      @if (open() && model().length > 0) {
        <div
          #menuPanel
          [class]="menuPanelClass()"
          [style.top.px]="appendTo() === 'body' ? menuTop() : null"
          [style.left.px]="appendTo() === 'body' ? menuLeft() : null"
          [style.max-height.px]="appendTo() === 'body' ? menuMaxHeight() : null"
          role="menu"
          [attr.aria-label]="expandAriaLabel() || null"
          (keydown)="onMenuKeydown($event)"
        >
          <ul class="flex-1 min-h-0 overflow-auto py-1">
            @for (item of model(); track $index) {
              @if (item.separator) {
                <li role="separator" class="my-1 border-t border-(--f-content-border-color)"></li>
              } @else if (item.visible !== false) {
                <li role="none">
                  <button
                    type="button"
                    role="menuitem"
                    tabindex="-1"
                    [disabled]="item.disabled"
                    [class]="itemClass(item)"
                    (click)="onItemClick($event, item)"
                  >
                    @if (item.icon) {
                      <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color)"></ui-icon>
                    }
                    <span class="flex-1 text-left">{{ item.label }}</span>
                    @if (item.badge) {
                      <span class="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{{ item.badge }}</span>
                    }
                  </button>
                </li>
              }
            }
          </ul>
        </div>
      }
    </div>
  `,
})
export class SplitButtonComponent {
  private readonly _el = inject(ElementRef);
  private readonly _group = viewChild<ElementRef<HTMLElement>>('group');
  private readonly _dropdownBtn = viewChild<ElementRef<HTMLButtonElement>>('dropdownButton');
  private readonly _menuPanel = viewChild<ElementRef<HTMLElement>>('menuPanel');

  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this._el.nativeElement.contains(e.target)) {
      this.close(false);
    }
  }

  readonly label = input<string>('');
  readonly icon = input<string>('');
  readonly model = input<MenuItem[]>([]);
  readonly severity = input<ButtonSeverity>('primary');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly raised = input(false, { transform: booleanAttribute });
  readonly rounded = input(false, { transform: booleanAttribute });
  readonly outlined = input(false, { transform: booleanAttribute });
  readonly text = input(false, { transform: booleanAttribute });
  readonly iconPos = input<'left' | 'right'>('left');
  readonly size = input<'small' | 'large' | null>(null);
  readonly menuStyleClass = input<string>('');
  readonly appendTo = input<'self' | 'body'>('body');
  readonly dropdownIcon = input<string>('');
  readonly expandAriaLabel = input<string>('');

  readonly onClick = output<MouseEvent>();
  readonly onDropdownClick = output<MouseEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();

  private readonly _placement = overlayPosition({
    active: () => this.open() && this.appendTo() === 'body',
    anchor: () => this._group()?.nativeElement,
    panel: () => this._menuPanel()?.nativeElement,
    options: () => ({ align: 'end' }),
  });
  readonly menuTop = computed(() => this._placement()?.top ?? 0);
  readonly menuLeft = computed(() => this._placement()?.left ?? 0);
  readonly menuMaxHeight = computed(() => this._placement()?.maxHeight ?? null);

  readonly groupClass = computed(() => {
    const shape = this.rounded() ? 'rounded-full' : 'rounded-lg';
    const raisedCls = this.raised() ? 'shadow-md' : '';
    return `inline-flex overflow-hidden ${shape} ${raisedCls}`;
  });

  readonly dropdownClass = computed(() => {
    const classes = computeButtonClasses({
      severity: this.severity(),
      text: this.text(),
      link: false,
      outlined: this.outlined(),
      rounded: this.rounded(),
      raised: false,
      fluid: false,
      size: this.size(),
      iconOnly: true,
    });
    const divider = this.outlined() || this.text() ? '' : 'border-l border-white/20';
    return `${classes} ${divider}`;
  });

  readonly menuPanelClass = computed(() => {
    const base = 'z-50 flex flex-col min-w-[10rem] bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-hidden';
    const position = this.appendTo() === 'body' ? 'fixed' : 'absolute right-0 top-full mt-1';
    return `${position} ${base} ${this.menuStyleClass()}`;
  });

  itemClass(item: MenuItem): string {
    const base = 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors focus:outline-none focus-visible:ring-focus';
    return item.disabled
      ? `${base} opacity-60 pointer-events-none text-(--f-text-muted-color)`
      : `${base} text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer`;
  }

  toggleMenu(e: MouseEvent): void {
    if (this.open()) {
      this.close(false);
    } else {
      this.openMenu();
    }
    this.onDropdownClick.emit(e);
  }

  onDropdownButtonKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.openMenu();
        queueMicrotask(() => this.focusItem(0));
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.openMenu();
        queueMicrotask(() => this.focusItem(-1));
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.close(true);
        }
        break;
    }
  }

  onMenuKeydown(event: KeyboardEvent): void {
    const items = this.menuItems();
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + 1 + items.length) % items.length]?.focus();
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i - 1 + items.length) % items.length]?.focus();
        break;
      }
      case 'Home':
        event.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        items[items.length - 1]?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        this.close(true);
        break;
    }
  }

  onItemClick(e: Event, item: MenuItem): void {
    if (item.disabled) return;
    item.command?.({ originalEvent: e, item });
    this.close(false);
  }

  private openMenu(): void {
    if (this.open()) return;
    this._open.set(true);
    this.onShow.emit();
  }

  private close(returnFocus: boolean): void {
    if (!this.open()) return;
    this._open.set(false);
    this.onHide.emit();
    if (returnFocus) this._dropdownBtn()?.nativeElement.focus();
  }

  private menuItems(): HTMLElement[] {
    return Array.from(this._menuPanel()?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  }

  private focusItem(index: number): void {
    const items = this.menuItems();
    if (!items.length) return;
    const target = index === -1 ? items[items.length - 1] : items[index];
    target?.focus();
  }
}
