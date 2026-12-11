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
import {
  overlayPlacementStyle,
  overlayPosition,
} from '../shared/overlay-position';
import { MenuItem } from '../../interfaces/menu-item';

export type MenuAppendTo = 'self' | 'body';

@Component({
  selector: 'f-menu',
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
        @if (item.selected) {
          <ui-icon name="check" class="text-primary text-sm shrink-0"></ui-icon>
        }
      }
    </ng-template>

    <ng-template #itemLiTpl let-item>
      @if (item.separator) {
        <li class="my-1 border-t border-(--f-content-border-color)" role="separator"></li>
      } @else if (item.visible !== false) {
        @let itemClass = item.disabled
          ? 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors opacity-60 pointer-events-none text-(--f-text-muted-color) focus:outline-none focus-visible:ring-focus'
          : item.selected
            ? 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors bg-primary/10 text-primary cursor-pointer focus:outline-none focus-visible:ring-focus'
            : 'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer focus:outline-none focus-visible:ring-focus';
        <li role="none" [class]="item.styleClass ?? ''" [style]="item.style ?? null">
          @if (item.routerLink) {
            <a
              role="menuitem"
              [attr.aria-checked]="item.selected ?? null"
              [attr.aria-disabled]="item.disabled ? true : null"
              [attr.data-p-disabled]="item.disabled ? true : null"
              [class]="itemClass"
              [routerLink]="item.disabled ? null : item.routerLink"
              [queryParams]="item.queryParams"
              (click)="onItemClick($event, item)"
            >
              <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
            </a>
          } @else if (item.url) {
            <a
              role="menuitem"
              [attr.aria-checked]="item.selected ?? null"
              [attr.aria-disabled]="item.disabled ? true : null"
              [attr.data-p-disabled]="item.disabled ? true : null"
              [class]="itemClass"
              [attr.href]="item.disabled ? null : item.url"
              [target]="item.target ?? null"
              (click)="onItemClick($event, item)"
            >
              <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
            </a>
          } @else {
            <button
              type="button"
              role="menuitem"
              [attr.aria-checked]="item.selected ?? null"
              [attr.aria-disabled]="item.disabled ? true : null"
              [attr.data-p-disabled]="item.disabled ? true : null"
              [class]="itemClass"
              (click)="onItemClick($event, item)"
            >
              <ng-container [ngTemplateOutlet]="contentTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
            </button>
          }
        </li>
      }
    </ng-template>

    @if (!popup() || visible()) {
      <div #container [class]="containerClass()" [style]="containerStyle()">
        @if (startTpl()) {
          <div class="px-3 py-2 border-b border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="startTpl()" />
          </div>
        }
        <ul class="flex-1 min-h-0 overflow-auto py-1" role="menu" (keydown)="onKeydown($event)">
          @if (hasGroups()) {
            @for (group of model(); track $index) {
              @if (group.separator) {
                <li class="my-1 border-t border-(--f-content-border-color)" role="separator"></li>
              } @else if (group.visible !== false) {
                @if (group.label) {
                  <li class="px-3 pt-2 pb-1 text-xs font-semibold text-(--f-text-muted-color) uppercase tracking-wide" role="none">{{ group.label }}</li>
                }
                @for (item of group.items; track $index) {
                  <ng-container [ngTemplateOutlet]="itemLiTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
                }
              }
            }
          } @else {
            @for (item of model(); track $index) {
              <ng-container [ngTemplateOutlet]="itemLiTpl" [ngTemplateOutletContext]="{ $implicit: item }" />
            }
            @empty {
              <li class="px-3 py-2 text-sm text-(--f-text-muted-color)">No items</li>
            }
          }
        </ul>
        @if (endTpl()) {
          <div class="px-3 py-2 border-t border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="endTpl()" />
          </div>
        }
      </div>
    }
  `,
})
export class MenuComponent {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly containerRef = viewChild<ElementRef<HTMLElement>>('container');

  readonly model = input<MenuItem[]>([]);
  readonly popup = input(false, { transform: booleanAttribute });
  readonly appendTo = input<MenuAppendTo>('self');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly _visible = signal(false);
  readonly visible = this._visible.asReadonly();
  private readonly _placement = overlayPosition({
    active: () => this.popup() && this.visible() && this.appendTo() === 'body',
    anchor: () => this._anchor,
    panel: () => this.containerRef()?.nativeElement,
  });
  private _openedAt = 0;
  private _anchor: HTMLElement | null = null;


  readonly fTemplates = contentChildren(FTemplateDirective);
  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }
  readonly itemTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('item'));
  readonly startTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('start'));
  readonly endTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('end'));

  readonly hasGroups = computed(() => this.model().some(item => !!item.items?.length));

  readonly containerClass = computed(() => {
    const base = 'min-w-[12rem] bg-(--f-overlay-popover-background) border border-(--f-content-border-color) rounded-lg overflow-hidden';
    if (!this.popup()) {
      return `w-full bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg overflow-hidden ${this.styleClass()}`;
    }
    const position = this.appendTo() === 'body' ? 'fixed' : 'absolute mt-1';
    return `${position} z-50 flex flex-col shadow-lg ${base} ${this.styleClass()}`;
  });

  readonly containerStyle = computed<Record<string, string>>(() => {
    const style = this.style() ?? {};
    if (this.popup() && this.appendTo() === 'body') {
      return { ...style, ...overlayPlacementStyle(this._placement()) };
    }
    return style;
  });

  toggle(event?: Event): void {
    if (this.visible()) this.hide();
    else this.show(event);
  }

  show(event?: Event): void {
    this._anchor = (event?.currentTarget as HTMLElement) ?? null;
    this._openedAt = Date.now();
    this._visible.set(true);
    this.onShow.emit();
  }

  hide(): void {
    if (!this._visible()) return;
    this._visible.set(false);
    this.onHide.emit();
  }

  onDocumentClick(e: MouseEvent): void {
    if (Date.now() - this._openedAt < 50) return;
    if (this.popup() && this.visible() && !this._el.nativeElement.contains(e.target as Node)) {
      this.hide();
    }
  }

  onItemClick(e: Event, item: MenuItem): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    item.command?.({ originalEvent: e, item });
    if (this.popup()) this.hide();
  }

  onKeydown(e: KeyboardEvent): void {
    const items = Array.from(
      (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="menuitem"]:not([data-p-disabled])'),
    );
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        items[(currentIndex + 1 + items.length) % items.length].focus();
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length].focus();
        break;
      }
      case 'Home': {
        e.preventDefault();
        items[0].focus();
        break;
      }
      case 'End': {
        e.preventDefault();
        items[items.length - 1].focus();
        break;
      }
      case 'Escape': {
        if (this.popup()) {
          e.preventDefault();
          this.hide();
        }
        break;
      }
      case ' ': {
        if (document.activeElement instanceof HTMLAnchorElement) {
          e.preventDefault();
          document.activeElement.click();
        }
        break;
      }
    }
  }
}
