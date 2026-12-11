import { booleanAttribute, Component, computed, effect, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../icon/ui-icon.component';
import { MenuItem } from '../../interfaces/menu-item';

@Component({
  selector: 'f-panelmenu',
  imports: [UiIconComponent, NgTemplateOutlet, RouterLink],
  host: { class: 'block w-full' },
  template: `
    <ng-template #contentTpl let-item let-level="level">
      @if (item.items?.length) {
        <ui-icon name="chevron-right" class="text-[10px] text-(--f-text-muted-color) shrink-0 transition-transform duration-[var(--f-transition-duration)]" [class.rotate-90]="isExpanded(item)"></ui-icon>
      } @else {
        <span class="inline-block w-2.5"></span>
      }
      @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon> }
      <span class="flex-1 truncate">{{ item.label }}</span>
    </ng-template>

    <ng-template #itemsTpl let-list let-level="level">
      <ul role="tree" [class.pl-4]="level > 0" (keydown)="onKeydown($event)">
        @for (item of list; track $index) {
          @if (item.visible !== false) {
            @let itemClass = itemClasses(item);
            <li [class]="item.styleClass ?? null" [style]="item.style ?? null">
              @if (item.routerLink) {
                <a
                  role="treeitem"
                  [class]="itemClass"
                  [attr.aria-level]="level + 1"
                  [attr.aria-expanded]="item.items?.length ? isExpanded(item) : null"
                  [attr.aria-disabled]="item.disabled || null"
                  [routerLink]="item.disabled ? null : item.routerLink"
                  [queryParams]="item.queryParams"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, level: level }" />
                </a>
              } @else if (item.url) {
                <a
                  role="treeitem"
                  [class]="itemClass"
                  [attr.aria-level]="level + 1"
                  [attr.aria-expanded]="item.items?.length ? isExpanded(item) : null"
                  [attr.aria-disabled]="item.disabled || null"
                  [attr.href]="item.disabled ? null : item.url"
                  [target]="item.target ?? null"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, level: level }" />
                </a>
              } @else {
                <button
                  type="button"
                  role="treeitem"
                  [class]="itemClass"
                  [attr.aria-level]="level + 1"
                  [attr.aria-expanded]="item.items?.length ? isExpanded(item) : null"
                  [attr.aria-disabled]="item.disabled || null"
                  (click)="onItemClick($event, item, level)"
                >
                  <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item, level: level }" />
                </button>
              }
              @if (item.items?.length) {
                <div class="grid [transition:grid-template-rows_220ms_ease]" [style.grid-template-rows]="isExpanded(item) ? '1fr' : '0fr'">
                  <div class="overflow-hidden">
                    <ng-container [ngTemplateOutlet]="itemsTpl" [ngTemplateOutletContext]="{ $implicit: item.items, level: level + 1 }" />
                  </div>
                </div>
              }
            </li>
          }
        }
      </ul>
    </ng-template>

    <div [class]="rootClass()" [style]="style()">
      <ng-container [ngTemplateOutlet]="itemsTpl" [ngTemplateOutletContext]="{ $implicit: model(), level: 0 }" />
    </div>
  `,
})
export class PanelMenuComponent {
  readonly model = input<MenuItem[]>([]);
  readonly multiple = input(true, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly rootClass = computed(
    () => `w-full bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg p-1.5 ${this.styleClass()}`,
  );

  private readonly expanded = signal<Set<MenuItem>>(new Set());
  private _seeded = false;

  constructor() {
    effect(() => {
      const list = this.model();
      if (this._seeded || list.length === 0) return;
      this._seeded = true;
      const seed = new Set<MenuItem>();
      const collect = (items: MenuItem[]): void => {
        for (const it of items) {
          if (it.expanded) seed.add(it);
          if (it.items?.length) collect(it.items);
        }
      };
      collect(list);
      if (seed.size) this.expanded.set(seed);
    });
  }

  isExpanded(item: MenuItem): boolean {
    return this.expanded().has(item);
  }

  itemClasses(item: MenuItem): string {
    return item.disabled
      ? 'w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left rounded-md transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus'
      : 'w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left rounded-md transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus';
  }

  onItemClick(e: Event, item: MenuItem, level: number): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.items?.length) {
      this.expanded.update(s => {
        const next = new Set(s);
        // Single-open mode only constrains sibling top-level panels, matching
        // PrimeNG's PanelMenu — nested groups always expand independently.
        if (level === 0 && !this.multiple()) {
          for (const it of this.model()) {
            if (it !== item) next.delete(it);
          }
        }
        next.has(item) ? next.delete(item) : next.add(item);
        return next;
      });
      return;
    }
    item.command?.({ originalEvent: e, item });
  }

  onKeydown(e: KeyboardEvent): void {
    e.stopPropagation();
    const ul = e.currentTarget as HTMLElement;
    const items = Array.from(ul.querySelectorAll<HTMLElement>(':scope > li > [role="treeitem"]'));
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        items[(currentIndex + 1 + items.length) % items.length]?.focus();
        break;
      case 'ArrowUp':
        e.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length]?.focus();
        break;
      case 'ArrowRight': {
        e.preventDefault();
        const target = document.activeElement as HTMLElement;
        if (target?.getAttribute('aria-expanded') === 'false') target.click();
        break;
      }
      case 'ArrowLeft': {
        e.preventDefault();
        const target = document.activeElement as HTMLElement;
        if (target?.getAttribute('aria-expanded') === 'true') {
          target.click();
        } else {
          const parentLi = ul.parentElement?.closest('li');
          parentLi?.querySelector<HTMLElement>(':scope > [role="treeitem"]')?.focus();
        }
        break;
      }
      case 'Home':
        e.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        e.preventDefault();
        items[items.length - 1]?.focus();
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
