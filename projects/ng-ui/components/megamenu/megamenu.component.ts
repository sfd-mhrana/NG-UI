import {
  Component,
  computed,
  contentChild,
  contentChildren,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { MenuItem } from '../../interfaces/menu-item';

export type MegaMenuOrientation = 'horizontal' | 'vertical';

@Component({
  selector: 'f-megamenu',
  imports: [UiIconComponent, RouterLink, NgTemplateOutlet],
  host: { class: 'block relative', '(document:click)': 'onDocumentClick($event)' },
  template: `
    <ng-template #contentTpl let-item let-root="root">
      @if (itemTpl()) {
        <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item }" />
      } @else if (root) {
        @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs"></ui-icon> }
        <span>{{ item.label }}</span>
        @if (item.items?.length) { <ui-icon [name]="orientation() === 'horizontal' ? 'chevron-down' : 'chevron-right'" class="text-[10px]"></ui-icon> }
      } @else {
        @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color)"></ui-icon> }
        {{ item.label }}
      }
    </ng-template>

    <div [class]="hostRowClass()" [style]="style()">
      @if (startTpl()) {
        <div class="shrink-0">
          <ng-container [ngTemplateOutlet]="startTpl()" />
        </div>
      }

      <div class="md:hidden flex items-center justify-end flex-1 p-1.5 bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg">
        <button
          type="button"
          class="inline-flex items-center justify-center w-8 h-8 rounded-md text-(--f-text-color) hover:bg-(--f-content-hover-background) transition-colors duration-[var(--f-transition-duration)] cursor-pointer focus:outline-none focus-visible:ring-focus"
          [attr.aria-expanded]="mobileOpen()"
          [attr.aria-label]="ariaLabel() || 'Toggle menu'"
          (click)="toggleMobile($event)"
        >
          <ui-icon name="bars" class="text-sm"></ui-icon>
        </button>
      </div>

      <ul [class]="rootClass()" role="menubar" [attr.aria-orientation]="orientation()" [attr.aria-label]="ariaLabel() || null" (keydown)="onRootKeydown($event)">
        @for (item of model(); track $index) {
          @if (item.visible !== false) {
            <li class="relative" role="none" (mouseenter)="onRootEnter(item)">
              @if (item.routerLink) {
                <a role="menuitem" [class]="rootItemClass(item)" [routerLink]="item.disabled ? null : item.routerLink" [queryParams]="item.queryParams" (click)="onRootClick($event, item)">
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: true }" />
                </a>
              } @else if (item.url) {
                <a role="menuitem" [class]="rootItemClass(item)" [attr.href]="item.disabled ? null : item.url" [target]="item.target ?? null" (click)="onRootClick($event, item)">
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: true }" />
                </a>
              } @else {
                <button type="button" role="menuitem" [class]="rootItemClass(item)" (click)="onRootClick($event, item)">
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, root: true }" />
                </button>
              }
              @if (item.items?.length && activeItem() === item) {
                <div
                  #megaPanel
                  [class]="panelClass()"
                  [style.grid-template-columns]="gridTemplateColumns(item)"
                  role="menu"
                  [attr.aria-label]="item.label ?? null"
                  (keydown)="onPanelKeydown($event)"
                >
                  @for (column of item.items; track $index) {
                    @if (column.visible !== false) {
                      <div [attr.data-mm-col]="$index">
                        @if (column.label) {
                          <div class="text-xs font-semibold uppercase tracking-wide text-(--f-text-muted-color) mb-2">{{ column.label }}</div>
                        }
                        <ul class="flex flex-col gap-1">
                          @for (link of column.items; track $index) {
                            @if (link.visible !== false) {
                              @let linkClass = leafItemClass(link);
                              <li [class]="link.styleClass ?? null" [style]="link.style ?? null">
                                @if (link.routerLink) {
                                  <a role="menuitem" [class]="linkClass" [routerLink]="link.disabled ? null : link.routerLink" [queryParams]="link.queryParams" (click)="onLeafClick($event, link)">
                                    <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: link, root: false }" />
                                  </a>
                                } @else if (link.url) {
                                  <a role="menuitem" [class]="linkClass" [attr.href]="link.disabled ? null : link.url" [target]="link.target ?? null" (click)="onLeafClick($event, link)">
                                    <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: link, root: false }" />
                                  </a>
                                } @else {
                                  <button type="button" role="menuitem" [class]="linkClass" (click)="onLeafClick($event, link)">
                                    <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: link, root: false }" />
                                  </button>
                                }
                              </li>
                            }
                          }
                        </ul>
                      </div>
                    }
                  }
                </div>
              }
            </li>
          }
        }
      </ul>

      @if (endTpl()) {
        <div class="shrink-0 ml-auto">
          <ng-container [ngTemplateOutlet]="endTpl()" />
        </div>
      }
    </div>

    @if (mobileOpen()) {
      <div class="md:hidden mt-1 p-1.5 bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg" role="menu" [attr.aria-label]="ariaLabel() || null">
        <ng-container [ngTemplateOutlet]="mobileListTpl" [ngTemplateOutletContext]="{ $implicit: model(), level: 0 }" />
      </div>
    }

    <ng-template #mobileContentTpl let-item>
      @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon> }
      <span class="flex-1 truncate">{{ item.label }}</span>
      @if (item.items?.length) {
        <ui-icon name="chevron-right" class="text-[10px] text-(--f-text-muted-color) shrink-0 transition-transform duration-[var(--f-transition-duration)]" [class.rotate-90]="isMobileExpanded(item)"></ui-icon>
      }
    </ng-template>

    <ng-template #mobileListTpl let-list let-level="level">
      <ul [class.pl-3]="level > 0">
        @for (item of list; track $index) {
          @if (item.visible !== false) {
            @let mClass = leafItemClass(item);
            <li [class]="item.styleClass ?? null" [style]="item.style ?? null">
              @if (item.routerLink) {
                <a role="menuitem" [class]="mClass" [routerLink]="item.disabled ? null : item.routerLink" [queryParams]="item.queryParams" (click)="onMobileItemClick($event, item)">
                  <ng-container [ngTemplateOutlet]="mobileContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </a>
              } @else if (item.url) {
                <a role="menuitem" [class]="mClass" [attr.href]="item.disabled ? null : item.url" [target]="item.target ?? null" (click)="onMobileItemClick($event, item)">
                  <ng-container [ngTemplateOutlet]="mobileContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </a>
              } @else {
                <button type="button" role="menuitem" [class]="mClass" (click)="onMobileItemClick($event, item)">
                  <ng-container [ngTemplateOutlet]="mobileContentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                </button>
              }
              @if (item.items?.length) {
                <div class="grid [transition:grid-template-rows_220ms_ease]" [style.grid-template-rows]="isMobileExpanded(item) ? '1fr' : '0fr'">
                  <div class="overflow-hidden">
                    <ng-container [ngTemplateOutlet]="mobileListTpl" [ngTemplateOutletContext]="{ $implicit: item.items, level: level + 1 }" />
                  </div>
                </div>
              }
            </li>
          }
        }
      </ul>
    </ng-template>
  `,
})
export class MegaMenuComponent {
  private readonly _el = inject(ElementRef);

  readonly model = input<MenuItem[]>([]);
  readonly orientation = input<MegaMenuOrientation>('horizontal');
  readonly ariaLabel = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly startRef = contentChild<TemplateRef<unknown>>('start');
  readonly endRef = contentChild<TemplateRef<unknown>>('end');
  readonly itemRef = contentChild<TemplateRef<unknown>>('item');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }

  readonly startTpl = computed<TemplateRef<unknown> | null>(() => this.startRef() ?? this.namedTemplate('start'));
  readonly endTpl = computed<TemplateRef<unknown> | null>(() => this.endRef() ?? this.namedTemplate('end'));
  readonly itemTpl = computed<TemplateRef<unknown> | null>(() => this.itemRef() ?? this.namedTemplate('item'));

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('megaPanel');

  private readonly _activeItem = signal<MenuItem | null>(null);
  readonly activeItem = this._activeItem.asReadonly();
  private readonly _panelAlign = signal<'start' | 'end'>('start');
  readonly panelAlign = this._panelAlign.asReadonly();
  private readonly _mobileOpen = signal(false);
  readonly mobileOpen = this._mobileOpen.asReadonly();
  private readonly _mobileExpanded = signal<Set<MenuItem>>(new Set());

  // Set once a panel has been opened via click; while dirty, hovering across
  // sibling root items follows the mouse (PrimeNG-style hover-after-click).
  private _dirty = false;

  readonly hostRowClass = computed(() => `flex items-center gap-2 relative ${this.styleClass()}`);

  readonly rootClass = computed(() =>
    this.orientation() === 'vertical'
      ? 'hidden md:flex md:flex-col items-stretch gap-1 p-1.5 bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg'
      : 'hidden md:flex items-center gap-1 p-1.5 bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg',
  );

  readonly panelClass = computed(() => {
    const alignClass = this.panelAlign() === 'end' ? 'right-0' : 'left-0';
    const posClass = this.orientation() === 'vertical' ? 'left-full top-0 ml-1' : `${alignClass} top-full mt-1`;
    return `absolute ${posClass} z-50 grid gap-8 p-5 bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay min-w-max max-h-[80vh] overflow-auto`;
  });

  rootItemClass(item: MenuItem): string {
    if (item.disabled) {
      return 'flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus';
    }
    return this.activeItem() === item
      ? 'flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors bg-(--f-content-hover-background) text-(--f-text-color) cursor-pointer focus:outline-none focus-visible:ring-focus'
      : 'flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus';
  }

  leafItemClass(item: MenuItem): string {
    return item.disabled
      ? 'w-full flex items-center gap-2 px-2 py-1.5 text-sm text-left rounded-md transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus'
      : 'w-full flex items-center gap-2 px-2 py-1.5 text-sm text-left rounded-md transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus';
  }

  gridTemplateColumns(item: MenuItem): string {
    const count = item.items?.length ?? 1;
    return `repeat(${Math.max(1, count)}, minmax(10rem, 1fr))`;
  }

  isMobileExpanded(item: MenuItem): boolean {
    return this._mobileExpanded().has(item);
  }

  onRootEnter(item: MenuItem): void {
    if (this._dirty && item.items?.length && this.activeItem() !== item) {
      this._activeItem.set(item);
      this.scheduleViewportCheck();
    }
  }

  onRootClick(e: Event, item: MenuItem): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.items?.length) {
      const opening = this.activeItem() !== item;
      this._activeItem.set(opening ? item : null);
      this._dirty = opening;
      if (opening) this.scheduleViewportCheck();
      return;
    }
    item.command?.({ originalEvent: e, item });
    this._activeItem.set(null);
    this._dirty = false;
  }

  onLeafClick(e: Event, item: MenuItem): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    item.command?.({ originalEvent: e, item });
    this._activeItem.set(null);
    this._dirty = false;
  }

  onMobileItemClick(e: Event, item: MenuItem): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.items?.length) {
      this._mobileExpanded.update(s => {
        const next = new Set(s);
        next.has(item) ? next.delete(item) : next.add(item);
        return next;
      });
      return;
    }
    item.command?.({ originalEvent: e, item });
    this._mobileOpen.set(false);
    this._mobileExpanded.set(new Set());
  }

  toggleMobile(e: Event): void {
    e.stopPropagation();
    this._mobileOpen.update(v => !v);
  }

  onDocumentClick(e: MouseEvent): void {
    if (!this._el.nativeElement.contains(e.target)) {
      this._activeItem.set(null);
      this._dirty = false;
      this._mobileOpen.set(false);
    }
  }

  private scheduleViewportCheck(): void {
    if (typeof window === 'undefined') return;
    setTimeout(() => this.adjustForViewport());
  }

  private adjustForViewport(): void {
    const panelEl = this.panelRef()?.nativeElement;
    if (!panelEl || typeof window === 'undefined') return;
    const rect = panelEl.getBoundingClientRect();
    this._panelAlign.set(rect.right > window.innerWidth ? 'end' : 'start');
  }

  onRootKeydown(e: KeyboardEvent): void {
    const items = Array.from(
      (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(':scope > li[role="none"] > [role="menuitem"]'),
    );
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const horizontal = this.orientation() === 'horizontal';

    const focusNext = () => items[(currentIndex + 1 + items.length) % items.length]?.focus();
    const focusPrev = () => items[(currentIndex - 1 + items.length) % items.length]?.focus();
    const openPanel = () => {
      const li = (document.activeElement as HTMLElement)?.closest('li');
      const trigger = li?.querySelector<HTMLElement>(':scope > [role="menuitem"]');
      trigger?.click();
      setTimeout(() => li?.querySelector<HTMLElement>('[data-mm-col] [role="menuitem"]')?.focus());
    };

    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        horizontal ? focusNext() : openPanel();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (horizontal) focusPrev(); else this._activeItem.set(null);
        break;
      case 'ArrowDown':
        e.preventDefault();
        horizontal ? openPanel() : focusNext();
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!horizontal) focusPrev();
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
        e.preventDefault();
        this._activeItem.set(null);
        this._dirty = false;
        break;
      case ' ':
        if (document.activeElement instanceof HTMLAnchorElement) {
          e.preventDefault();
          document.activeElement.click();
        }
        break;
    }
  }

  onPanelKeydown(e: KeyboardEvent): void {
    e.stopPropagation();
    const panel = e.currentTarget as HTMLElement;
    const columns = Array.from(panel.querySelectorAll<HTMLElement>('[data-mm-col]'));
    const target = document.activeElement as HTMLElement;
    const colEl = target?.closest<HTMLElement>('[data-mm-col]') ?? null;
    const colIndex = colEl ? columns.indexOf(colEl) : -1;
    const colItems = colEl ? Array.from(colEl.querySelectorAll<HTMLElement>('[role="menuitem"]')) : [];
    const rowIndex = colItems.indexOf(target);

    const focusColumn = (col: HTMLElement | undefined) => {
      if (!col) return;
      const colItemEls = Array.from(col.querySelectorAll<HTMLElement>('[role="menuitem"]'));
      (colItemEls[Math.min(rowIndex, colItemEls.length - 1)] ?? colItemEls[0])?.focus();
    };

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (colItems.length) colItems[(rowIndex + 1 + colItems.length) % colItems.length]?.focus();
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (colItems.length) colItems[(rowIndex - 1 + colItems.length) % colItems.length]?.focus();
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (columns.length) focusColumn(columns[(colIndex + 1 + columns.length) % columns.length]);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (columns.length) focusColumn(columns[(colIndex - 1 + columns.length) % columns.length]);
        break;
      case 'Home':
        e.preventDefault();
        colItems[0]?.focus();
        break;
      case 'End':
        e.preventDefault();
        colItems[colItems.length - 1]?.focus();
        break;
      case 'Escape':
        e.preventDefault();
        this._activeItem.set(null);
        this._dirty = false;
        break;
      case ' ':
        if (document.activeElement instanceof HTMLAnchorElement) {
          e.preventDefault();
          document.activeElement.click();
        }
        break;
    }
  }
}
