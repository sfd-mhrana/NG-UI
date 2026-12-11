import {
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../icon/ui-icon.component';
import { BadgeComponent } from '../badge/badge.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { overlayPosition } from '../shared/overlay-position';
import { MenuItem } from '../../interfaces/menu-item';

const SUBMENU_ESTIMATED_WIDTH = 192;

@Component({
  selector: 'f-tieredmenu',
  imports: [UiIconComponent, BadgeComponent, NgTemplateOutlet, RouterLink],
  host: { class: 'block', '(document:click)': 'onDocumentClick($event)' },
  template: `
    <ng-template #contentTpl let-item>
      @if (itemTpl()) {
        <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item }" />
      } @else {
        @if (item.icon) {
          <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
        }
        <span class="flex-1 truncate">{{ item.label }}</span>
        @if (item.badge) {
          <f-badge [value]="item.badge" [styleClass]="item.badgeStyleClass ?? ''" size="small" class="shrink-0"></f-badge>
        }
        @if (item.items?.length) {
          <ui-icon name="chevron-right" class="text-[10px] text-(--f-text-muted-color) shrink-0"></ui-icon>
        }
      }
    </ng-template>

    <ng-template #itemsTpl let-list let-root="root" let-level="level">
      <ul
        [class]="root
          ? 'py-1 min-w-[12rem] bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-visible'
          : 'py-1 min-w-[12rem] bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-visible absolute top-0 z-[70]'"
        [class.left-full]="!root && !flipByLevel()[level]"
        [class.ml-0.5]="!root && !flipByLevel()[level]"
        [class.right-full]="!root && flipByLevel()[level]"
        [class.mr-0.5]="!root && flipByLevel()[level]"
        role="menu"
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
                  (keydown.arrowRight)="onArrowRight($event, item, level)"
                  (keydown.arrowLeft)="onArrowLeft($event, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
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
                  (keydown.arrowRight)="onArrowRight($event, item, level)"
                  (keydown.arrowLeft)="onArrowLeft($event, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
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
                  (keydown.arrowRight)="onArrowRight($event, item, level)"
                  (keydown.arrowLeft)="onArrowLeft($event, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </button>
              }
              @if (item.items?.length && isItemActive(item, level)) {
                <ng-container [ngTemplateOutlet]="itemsTpl" [ngTemplateOutletContext]="{ $implicit: item.items, root: false, level: level + 1 }" />
              }
            </li>
          }
        }
      </ul>
    </ng-template>

    @if (!popup() || visible()) {
      <div
        #container
        [class]="containerClass()"
        [style]="style()"
        [style.top.px]="popup() ? top() : null"
        [style.left.px]="popup() ? left() : null"
        (keydown)="onKeydown($event)"
      >
        @if (startTpl()) {
          <div class="px-3 py-2 border-b border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="startTpl()" />
          </div>
        }
        <ng-container [ngTemplateOutlet]="itemsTpl" [ngTemplateOutletContext]="{ $implicit: model(), root: true, level: 0 }" />
        @if (endTpl()) {
          <div class="px-3 py-2 border-t border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="endTpl()" />
          </div>
        }
      </div>
    }
  `,
})
export class TieredMenuComponent {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly containerRef = viewChild<ElementRef<HTMLElement>>('container');

  readonly model = input<MenuItem[]>([]);
  readonly popup = input(false, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();
  private readonly _placement = overlayPosition({
    active: () => this.popup() && this.visible(),
    anchor: () => this._anchor,
    panel: () => this.containerRef()?.nativeElement,
    // Submenus fly out of the container, so it must stay overflow-visible.
    options: () => ({ clampHeight: false }),
  });
  readonly top = computed(() => this._placement()?.top ?? 0);
  readonly left = computed(() => this._placement()?.left ?? 0);
  private _openedAt = 0;
  private _anchor: HTMLElement | null = null;

  private readonly _activeItemPath = signal<MenuItem[]>([]);
  private readonly _flipByLevel = signal<Record<number, boolean>>({});
  readonly flipByLevel = this._flipByLevel.asReadonly();

  readonly fTemplates = contentChildren(FTemplateDirective);
  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }
  readonly itemTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('item'));
  readonly startTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('start'));
  readonly endTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('end'));

  readonly containerClass = computed(() => {
    const position = this.popup() ? 'fixed z-50' : 'relative inline-block';
    return `${position} ${this.styleClass()}`;
  });

  toggle(event?: Event): void {
    event?.stopPropagation();
    if (this.visible()) this.hide();
    else this.show(event);
  }

  show(event?: Event): void {
    event?.stopPropagation();
    this._anchor = (event?.currentTarget as HTMLElement) ?? null;
    this._openedAt = Date.now();
    this._activeItemPath.set([]);
    this._flipByLevel.set({});
    this._visible.set(true);
    this.onShow.emit();
  }

  hide(): void {
    if (!this._visible()) return;
    this._visible.set(false);
    this._activeItemPath.set([]);
    this.onHide.emit();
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

  onDocumentClick(e: MouseEvent): void {
    if (Date.now() - this._openedAt < 50) return;
    if (this.popup() && this.visible() && !this._el.nativeElement.contains(e.target as Node)) {
      this.hide();
    }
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
    if (this.popup()) this.hide();
    else this._activeItemPath.set([]);
  }

  onArrowRight(e: Event, item: MenuItem, level: number): void {
    if (!item.items?.length || item.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    this._activeItemPath.set([...this._activeItemPath().slice(0, level), item]);
    queueMicrotask(() => {
      this._el.nativeElement.querySelector<HTMLElement>(`[data-level="${level + 1}"]`)?.focus();
    });
  }

  onArrowLeft(e: Event, level: number): void {
    if (level <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    const parentItem = this._activeItemPath()[level - 1];
    this._activeItemPath.set(this._activeItemPath().slice(0, level - 1));
    queueMicrotask(() => {
      const parentItems = this.itemsAtLevel(level - 1);
      const index = parentItems.indexOf(parentItem);
      this._el.nativeElement.querySelectorAll<HTMLElement>(`[data-level="${level - 1}"]`)[index]?.focus();
    });
  }

  onKeydown(e: KeyboardEvent): void {
    const target = document.activeElement as HTMLElement;
    const ul = target?.closest('ul');
    if (!ul) return;
    const items = Array.from(ul.querySelectorAll<HTMLElement>(':scope > li[role="none"] > [role="menuitem"]:not([data-p-disabled])'));
    const currentIndex = items.indexOf(target);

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
      case 'Escape':
        if (this.popup()) {
          e.preventDefault();
          this.hide();
        }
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
}
