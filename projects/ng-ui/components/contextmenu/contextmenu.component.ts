import {
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../icon/ui-icon.component';
import { MenuItem } from '../../interfaces/menu-item';

const SUBMENU_ESTIMATED_WIDTH = 192;

@Component({
  selector: 'f-contextmenu',
  imports: [UiIconComponent, NgTemplateOutlet, RouterLink],
  host: {
    class: 'block',
    '(document:click)': 'onDocumentClick($event)',
    '(document:contextmenu)': 'onDocumentContextMenu($event)',
  },
  template: `
    <ng-template #contentTpl let-item>
      @if (item.icon) {
        <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
      }
      <span class="flex-1 truncate">{{ item.label }}</span>
      @if (item.badge) {
        <span class="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{{ item.badge }}</span>
      }
      @if (item.items?.length) {
        <ui-icon name="chevron-right" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
      }
    </ng-template>

    <ng-template #listTpl let-items let-level="level">
      <ul
        class="py-1 min-w-[12rem] bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-hidden"
        role="menu"
      >
        @for (item of items; track $index) {
          @if (item.separator) {
            <li class="my-1 border-t border-(--f-content-border-color)" role="separator"></li>
          } @else if (item.visible !== false) {
            @let itemClass = item.disabled
              ? 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus'
              : 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus';
            <li role="none" class="relative" (mouseenter)="onItemMouseEnter($event, item, level)">
              @if (item.routerLink) {
                <a
                  role="menuitem"
                  [class]="itemClass"
                  [attr.data-level]="level"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, level) : null"
                  [routerLink]="item.disabled ? null : item.routerLink"
                  [queryParams]="item.queryParams"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </a>
              } @else if (item.url) {
                <a
                  role="menuitem"
                  [class]="itemClass"
                  [attr.data-level]="level"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, level) : null"
                  [attr.href]="item.disabled ? null : item.url"
                  [target]="item.target ?? null"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </a>
              } @else {
                <button
                  type="button"
                  role="menuitem"
                  [class]="itemClass"
                  [attr.data-level]="level"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, level) : null"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </button>
              }
              @if (item.items?.length && isItemActive(item, level)) {
                <div
                  class="absolute top-0 z-[70]"
                  [class.left-full]="!flipByLevel()[level]"
                  [class.ml-0.5]="!flipByLevel()[level]"
                  [class.right-full]="flipByLevel()[level]"
                  [class.mr-0.5]="flipByLevel()[level]"
                >
                  <ng-container [ngTemplateOutlet]="listTpl" [ngTemplateOutletContext]="{ $implicit: item.items, level: level + 1 }" />
                </div>
              }
            </li>
          }
        }
      </ul>
    </ng-template>

    @if (visible()) {
      <div #container class="fixed z-[60]" [style.top.px]="y()" [style.left.px]="x()" (keydown)="onKeydown($event)">
        <ng-container [ngTemplateOutlet]="listTpl" [ngTemplateOutletContext]="{ $implicit: model(), level: 0 }" />
      </div>
    }
  `,
})
export class ContextMenuComponent {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly containerRef = viewChild<ElementRef<HTMLElement>>('container');

  readonly model = input<MenuItem[]>([]);
  readonly target = input<string>('');
  readonly global = input(false, { transform: booleanAttribute });

  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();
  private readonly _x = signal(0);
  readonly x = this._x.asReadonly();
  private readonly _y = signal(0);
  readonly y = this._y.asReadonly();

  private readonly _activeItemPath = signal<MenuItem[]>([]);
  private readonly _flipByLevel = signal<Record<number, boolean>>({});
  readonly flipByLevel = this._flipByLevel.asReadonly();

  show(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this._activeItemPath.set([]);
    this._flipByLevel.set({});
    const clientX = event.clientX;
    const clientY = event.clientY;
    this._x.set(clientX);
    this._y.set(clientY);
    this._visible.set(true);
    this.onShow.emit();
    queueMicrotask(() => this.repositionRoot(clientX, clientY));
  }

  hide(): void {
    if (!this._visible()) return;
    this._visible.set(false);
    this._activeItemPath.set([]);
    this.onHide.emit();
  }

  onDocumentContextMenu(e: MouseEvent): void {
    if (this.global()) {
      this.show(e);
      return;
    }
    const sel = this.target();
    if (!sel) return;
    const targetEl = (e.target as HTMLElement)?.closest(sel);
    if (targetEl) this.show(e);
  }

  onDocumentClick(e: MouseEvent): void {
    if (this.visible() && !this._el.nativeElement.contains(e.target as Node)) {
      this.hide();
    }
  }

  isItemActive(item: MenuItem, level: number): boolean {
    return this._activeItemPath()[level] === item;
  }

  itemsAtLevel(level: number): MenuItem[] {
    return level === 0 ? this.model() : (this._activeItemPath()[level - 1]?.items ?? []);
  }

  onItemMouseEnter(event: MouseEvent, item: MenuItem, level: number): void {
    if (item.disabled) return;
    const path = this._activeItemPath().slice(0, level);
    if (item.items?.length) {
      path.push(item);
      const li = event.currentTarget as HTMLElement;
      const rect = li.getBoundingClientRect();
      const flip = rect.right + SUBMENU_ESTIMATED_WIDTH > window.innerWidth;
      this._flipByLevel.update(m => ({ ...m, [level]: flip }));
    }
    this._activeItemPath.set(path);
  }

  onItemClick(e: Event, item: MenuItem, level: number): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.items?.length) {
      e.preventDefault();
      const path = this._activeItemPath();
      this._activeItemPath.set(
        this.isItemActive(item, level) ? path.slice(0, level) : [...path.slice(0, level), item],
      );
      return;
    }
    item.command?.({ originalEvent: e, item });
    this.hide();
  }

  onKeydown(e: KeyboardEvent): void {
    const activeEl = document.activeElement as HTMLElement | null;
    const level = Number(activeEl?.dataset['level'] ?? 0);
    const ul = activeEl?.closest('ul[role="menu"]');
    const items = ul ? Array.from(ul.querySelectorAll<HTMLElement>(':scope > li > [role="menuitem"]')) : [];
    const currentIndex = items.indexOf(activeEl as HTMLElement);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        items[(currentIndex + 1 + items.length) % items.length]?.focus();
        break;
      case 'ArrowUp':
        e.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length]?.focus();
        break;
      case 'Home':
        e.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        e.preventDefault();
        items[items.length - 1]?.focus();
        break;
      case 'ArrowRight':
        e.preventDefault();
        this.openFocusedSubmenu(level, currentIndex);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.closeCurrentLevel(level);
        break;
      case 'Escape':
        e.preventDefault();
        this.hide();
        break;
      case 'Enter':
      case ' ':
        if (activeEl) {
          e.preventDefault();
          activeEl.click();
        }
        break;
    }
  }

  private openFocusedSubmenu(level: number, index: number): void {
    if (index < 0) return;
    const item = this.itemsAtLevel(level)[index];
    if (!item?.items?.length || item.disabled) return;
    this._activeItemPath.set([...this._activeItemPath().slice(0, level), item]);
    queueMicrotask(() => {
      this._el.nativeElement.querySelector<HTMLElement>(`[data-level="${level + 1}"]`)?.focus();
    });
  }

  private closeCurrentLevel(level: number): void {
    if (level <= 0) return;
    const parentItem = this._activeItemPath()[level - 1];
    this._activeItemPath.set(this._activeItemPath().slice(0, level - 1));
    queueMicrotask(() => {
      const parentItems = this.itemsAtLevel(level - 1);
      const index = parentItems.indexOf(parentItem);
      this._el.nativeElement.querySelectorAll<HTMLElement>(`[data-level="${level - 1}"]`)[index]?.focus();
    });
  }

  private repositionRoot(clientX: number, clientY: number): void {
    const el = this.containerRef()?.nativeElement;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let x = clientX;
    let y = clientY;
    if (x + rect.width > window.innerWidth) x = Math.max(0, clientX - rect.width);
    if (y + rect.height > window.innerHeight) y = Math.max(0, clientY - rect.height);
    this._x.set(x);
    this._y.set(y);
  }
}
