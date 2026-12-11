import {
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../icon/ui-icon.component';
import { BadgeComponent } from '../badge/badge.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { MenuItem } from '../../interfaces/menu-item';

const SUBMENU_ESTIMATED_WIDTH = 192;

@Component({
  selector: 'f-menubar',
  imports: [UiIconComponent, BadgeComponent, NgTemplateOutlet, RouterLink],
  host: {
    class: 'block',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <ng-template #contentTpl let-item let-root="root">
      @if (itemTpl()) {
        <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item, root }" />
      } @else {
        @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs shrink-0"></ui-icon> }
        <span class="flex-1 truncate">{{ item.label }}</span>
        @if (item.badge) {
          <f-badge [value]="item.badge" [styleClass]="item.badgeStyleClass ?? ''" size="small" class="shrink-0"></f-badge>
        }
        @if (item.items?.length) {
          <ui-icon [name]="root ? 'chevron-down' : 'chevron-right'" class="text-[10px] shrink-0"></ui-icon>
        }
      }
    </ng-template>

    <ng-template #submenuTpl let-list let-level="level">
      <ul
        class="py-1 min-w-[12rem] bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-visible"
        role="menu"
        (keydown)="onSubmenuKeydown($event)"
      >
        @for (item of list; track $index) {
          @if (item.separator) {
            <li class="my-1 border-t border-(--f-content-border-color)" role="separator"></li>
          } @else if (item.visible !== false) {
            @let itemClass = item.disabled
              ? 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus'
              : 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus';
            <li role="none" class="relative" [class]="item.styleClass ?? ''" [style]="item.style ?? null" (mouseenter)="onItemMouseEnter($event, item, level)">
              @if (item.routerLink) {
                <a
                  role="menuitem"
                  [attr.data-level]="level"
                  [attr.aria-disabled]="item.disabled ? true : null"
                  [attr.data-p-disabled]="item.disabled ? true : null"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, level) : null"
                  [class]="itemClass"
                  [routerLink]="item.disabled ? null : item.routerLink"
                  [queryParams]="item.queryParams"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: false }" />
                </a>
              } @else if (item.url) {
                <a
                  role="menuitem"
                  [attr.data-level]="level"
                  [attr.aria-disabled]="item.disabled ? true : null"
                  [attr.data-p-disabled]="item.disabled ? true : null"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, level) : null"
                  [class]="itemClass"
                  [attr.href]="item.disabled ? null : item.url"
                  [target]="item.target ?? null"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: false }" />
                </a>
              } @else {
                <button
                  type="button"
                  role="menuitem"
                  [attr.data-level]="level"
                  [attr.aria-disabled]="item.disabled ? true : null"
                  [attr.data-p-disabled]="item.disabled ? true : null"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, level) : null"
                  [class]="itemClass"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: false }" />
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
                  <ng-container [ngTemplateOutlet]="submenuTpl" [ngTemplateOutletContext]="{ $implicit: item.items, level: level + 1 }" />
                </div>
              }
            </li>
          }
        }
      </ul>
    </ng-template>

    <div [class]="wrapperClass()" [style]="style()" (mouseleave)="onMenuMouseLeave()">
      @if (startTpl()) {
        <div class="flex items-center">
          <ng-container [ngTemplateOutlet]="startTpl()" />
        </div>
      }

      @if (isMobile()) {
        <button
          type="button"
          class="p-2 rounded-md text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus"
          [attr.aria-expanded]="mobileActive()"
          aria-label="Toggle menu"
          (click)="toggleMobile($event)"
        >
          <ui-icon name="bars" class="text-sm"></ui-icon>
        </button>
      }

      <ul [class]="rootListClass()" role="menubar" (keydown)="onRootKeydown($event)">
        @for (item of model(); track $index) {
          @if (item.visible !== false) {
            @let rootClass = item.disabled
              ? 'flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus'
              : (isItemActive(item, 0)
                  ? 'flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors bg-(--f-content-hover-background) text-(--f-text-color) cursor-pointer focus:outline-none focus-visible:ring-focus'
                  : 'flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus');
            <li class="relative" role="none" [class]="item.styleClass ?? ''" [style]="item.style ?? null" (mouseenter)="onItemMouseEnter($event, item, 0)">
              @if (item.routerLink) {
                <a
                  role="menuitem"
                  [attr.data-level]="0"
                  [attr.aria-disabled]="item.disabled ? true : null"
                  [attr.data-p-disabled]="item.disabled ? true : null"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, 0) : null"
                  [class]="rootClass"
                  [routerLink]="item.disabled ? null : item.routerLink"
                  [queryParams]="item.queryParams"
                  (click)="onItemClick($event, item, 0)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: true }" />
                </a>
              } @else if (item.url) {
                <a
                  role="menuitem"
                  [attr.data-level]="0"
                  [attr.aria-disabled]="item.disabled ? true : null"
                  [attr.data-p-disabled]="item.disabled ? true : null"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, 0) : null"
                  [class]="rootClass"
                  [attr.href]="item.disabled ? null : item.url"
                  [target]="item.target ?? null"
                  (click)="onItemClick($event, item, 0)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: true }" />
                </a>
              } @else {
                <button
                  type="button"
                  role="menuitem"
                  [attr.data-level]="0"
                  [attr.aria-disabled]="item.disabled ? true : null"
                  [attr.data-p-disabled]="item.disabled ? true : null"
                  [attr.aria-haspopup]="item.items?.length ? 'menu' : null"
                  [attr.aria-expanded]="item.items?.length ? isItemActive(item, 0) : null"
                  [class]="rootClass"
                  (click)="onItemClick($event, item, 0)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: true }" />
                </button>
              }
              @if (item.items?.length && isItemActive(item, 0)) {
                <div class="absolute left-0 top-full mt-1 z-[70]">
                  <ng-container [ngTemplateOutlet]="submenuTpl" [ngTemplateOutletContext]="{ $implicit: item.items, level: 1 }" />
                </div>
              }
            </li>
          }
        }
      </ul>

      @if (endTpl()) {
        <div class="flex items-center ml-auto">
          <ng-container [ngTemplateOutlet]="endTpl()" />
        </div>
      }
    </div>
  `,
})
export class MenubarComponent {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly model = input<MenuItem[]>([]);
  readonly autoDisplay = input(true, { transform: booleanAttribute });
  readonly breakpoint = input<string>('960px');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly fTemplates = contentChildren(FTemplateDirective);
  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }
  readonly itemTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('item'));
  readonly startTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('start'));
  readonly endTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('end'));

  private readonly _windowWidth = signal(
    typeof window !== 'undefined' ? window.innerWidth : Number.POSITIVE_INFINITY,
  );
  readonly isMobile = computed(() => this._windowWidth() <= parseInt(this.breakpoint(), 10));

  private readonly _mobileActive = signal(false);
  readonly mobileActive = this._mobileActive.asReadonly();

  private readonly _activeItemPath = signal<MenuItem[]>([]);
  private readonly _flipByLevel = signal<Record<number, boolean>>({});
  readonly flipByLevel = this._flipByLevel.asReadonly();
  private _dirty = false;
  private _hoverCloseTimer: ReturnType<typeof setTimeout> | null = null;

  readonly wrapperClass = computed(() =>
    `flex flex-wrap items-center gap-1 p-1.5 bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg ${this.styleClass()}`,
  );

  readonly rootListClass = computed(() => {
    if (this.isMobile()) {
      return this.mobileActive()
        ? 'flex flex-col gap-1 w-full basis-full order-last mt-1'
        : 'hidden';
    }
    return 'flex items-center gap-1';
  });

  constructor() {
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed())
        .subscribe(() => this._windowWidth.set(window.innerWidth));
    }
  }

  toggleMobile(e: Event): void {
    e.stopPropagation();
    this._mobileActive.update(v => !v);
    this._activeItemPath.set([]);
  }

  isItemActive(item: MenuItem, level: number): boolean {
    return this._activeItemPath()[level] === item;
  }

  itemsAtLevel(level: number): MenuItem[] {
    return level === 0 ? this.model() : (this._activeItemPath()[level - 1]?.items ?? []);
  }

  onItemMouseEnter(event: MouseEvent, item: MenuItem, level: number): void {
    if (item.disabled) return;
    if (this._hoverCloseTimer) { clearTimeout(this._hoverCloseTimer); this._hoverCloseTimer = null; }
    if (level === 0 && !this.autoDisplay() && !this._dirty) return;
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

  onMenuMouseLeave(): void {
    if (!this._activeItemPath().length) return;
    this._hoverCloseTimer = setTimeout(() => {
      this._activeItemPath.set([]);
      this._dirty = false;
    }, 150);
  }

  onItemClick(e: Event, item: MenuItem, level: number): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.items?.length) {
      e.preventDefault();
      this._dirty = true;
      const path = this._activeItemPath();
      this._activeItemPath.set(
        this.isItemActive(item, level) ? path.slice(0, level) : [...path.slice(0, level), item],
      );
      return;
    }
    item.command?.({ originalEvent: e, item });
    this._activeItemPath.set([]);
    this._dirty = false;
    this._mobileActive.set(false);
  }

  onDocumentClick(e: MouseEvent): void {
    if (!this._el.nativeElement.contains(e.target as Node)) {
      this._activeItemPath.set([]);
      this._dirty = false;
      this._mobileActive.set(false);
    }
  }

  onRootKeydown(e: KeyboardEvent): void {
    const items = Array.from(
      (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(':scope > li[role="none"] > [role="menuitem"]:not([data-p-disabled])'),
    );
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        items[(currentIndex + 1 + items.length) % items.length]?.focus();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length]?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        this.openFocusedSubmenu(0);
        break;
      case 'Escape':
        e.preventDefault();
        this._activeItemPath.set([]);
        this._dirty = false;
        break;
      case 'Enter':
      case ' ':
        if (document.activeElement instanceof HTMLElement) {
          e.preventDefault();
          document.activeElement.click();
        }
        break;
    }
  }

  onSubmenuKeydown(e: KeyboardEvent): void {
    e.stopPropagation();
    const activeEl = document.activeElement as HTMLElement | null;
    const level = Number(activeEl?.dataset['level'] ?? 1);
    const ul = activeEl?.closest('ul[role="menu"]');
    const items = ul ? Array.from(ul.querySelectorAll<HTMLElement>(':scope > li[role="none"] > [role="menuitem"]:not([data-p-disabled])')) : [];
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
        this.openFocusedSubmenu(level);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.closeCurrentLevel(level);
        break;
      case 'Escape':
        e.preventDefault();
        this._activeItemPath.set([]);
        this._dirty = false;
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

  private openFocusedSubmenu(level: number): void {
    const activeEl = document.activeElement as HTMLElement | null;
    if (!activeEl) return;
    const container = activeEl.closest('ul[role="menu"], ul[role="menubar"]');
    if (!container) return;
    const allItems = Array.from(container.querySelectorAll<HTMLElement>(':scope > li[role="none"] > [role="menuitem"]'));
    const index = allItems.indexOf(activeEl);
    if (index < 0) return;
    const item = this.itemsAtLevel(level)[index];
    if (!item?.items?.length || item.disabled) return;
    this._dirty = true;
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
}
