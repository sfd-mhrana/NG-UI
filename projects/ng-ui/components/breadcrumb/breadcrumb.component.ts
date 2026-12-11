import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, contentChildren, input, TemplateRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../icon/ui-icon.component';
import { MenuItem } from '../../interfaces/menu-item';
import { FTemplateDirective } from '../shared/ftemplate.directive';

@Component({
  selector: 'f-breadcrumb',
  imports: [UiIconComponent, RouterLink, NgTemplateOutlet],
  host: { class: 'block' },
  template: `
    <nav role="navigation" [attr.aria-label]="ariaLabel()" [class]="styleClass()" [style]="style()">
      <ol class="flex items-center gap-2 text-sm flex-wrap">
        @if (home()) {
          <li class="flex items-center gap-2">
            @if (itemTpl()) {
              <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: home() }" />
            } @else if (home()!.routerLink) {
              <a [class]="homeClass()" [attr.aria-disabled]="home()!.disabled ? true : null" [attr.tabindex]="home()!.disabled ? -1 : null" [routerLink]="home()!.disabled ? null : home()!.routerLink" [queryParams]="home()!.queryParams" (click)="onItemClick($event, home()!)">
                <ui-icon [name]="home()!.icon || 'home'" class="text-xs"></ui-icon>
              </a>
            } @else if (home()!.url) {
              <a [class]="homeClass()" [attr.aria-disabled]="home()!.disabled ? true : null" [attr.tabindex]="home()!.disabled ? -1 : null" [attr.href]="home()!.disabled ? null : home()!.url" [target]="home()!.target ?? null" (click)="onItemClick($event, home()!)">
                <ui-icon [name]="home()!.icon || 'home'" class="text-xs"></ui-icon>
              </a>
            } @else {
              <button type="button" [class]="homeClass()" [disabled]="home()!.disabled" (click)="onItemClick($event, home()!)">
                <ui-icon [name]="home()!.icon || 'home'" class="text-xs"></ui-icon>
              </button>
            }
            @if (model().length) {
              @if (separatorTpl()) {
                <ng-container [ngTemplateOutlet]="separatorTpl()" />
              } @else {
                <ui-icon name="chevron-right" class="text-[10px] text-(--f-text-muted-color)"></ui-icon>
              }
            }
          </li>
        }
        @for (item of model(); track $index) {
          <li class="flex items-center gap-2">
            @if (itemTpl()) {
              <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item }" />
            } @else if (item.routerLink) {
              <a [class]="itemLinkClass(item, $last)" [attr.aria-current]="$last ? 'page' : null" [attr.aria-disabled]="item.disabled ? true : null" [attr.tabindex]="item.disabled ? -1 : null" [routerLink]="item.disabled ? null : item.routerLink" [queryParams]="item.queryParams" (click)="onItemClick($event, item)">
                @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs"></ui-icon> }
                {{ item.label }}
              </a>
            } @else if (item.url) {
              <a [class]="itemLinkClass(item, $last)" [attr.aria-current]="$last ? 'page' : null" [attr.aria-disabled]="item.disabled ? true : null" [attr.tabindex]="item.disabled ? -1 : null" [attr.href]="item.disabled ? null : item.url" [target]="item.target ?? null" (click)="onItemClick($event, item)">
                @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs"></ui-icon> }
                {{ item.label }}
              </a>
            } @else {
              <button type="button" [class]="itemLinkClass(item, $last)" [attr.aria-current]="$last ? 'page' : null" [disabled]="item.disabled" (click)="onItemClick($event, item)">
                @if (item.icon) { <ui-icon [name]="item.icon" class="text-xs"></ui-icon> }
                {{ item.label }}
              </button>
            }
            @if (!$last) {
              @if (separatorTpl()) {
                <ng-container [ngTemplateOutlet]="separatorTpl()" />
              } @else {
                <ui-icon name="chevron-right" class="text-[10px] text-(--f-text-muted-color)"></ui-icon>
              }
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class BreadcrumbComponent {
  readonly model = input<MenuItem[]>([]);
  readonly home = input<MenuItem | null>(null);
  readonly ariaLabel = input<string>('Breadcrumb');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  private readonly fTemplates = contentChildren(FTemplateDirective);
  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }
  readonly itemTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('item'));
  readonly separatorTpl = computed<TemplateRef<unknown> | null>(() => this.namedTemplate('separator'));

  readonly homeClass = computed(() => {
    const interactive = !this.home()?.disabled;
    return `text-(--f-text-muted-color) hover:text-(--f-text-color) transition-colors focus:outline-none focus-visible:ring-focus ${interactive ? 'cursor-pointer' : 'pointer-events-none opacity-50 cursor-not-allowed'}`;
  });

  itemLinkClass(item: MenuItem, last: boolean): string {
    if (last) return 'transition-colors text-(--f-text-color) font-medium pointer-events-none focus:outline-none focus-visible:ring-focus';
    const interactive = !item.disabled;
    return `transition-colors text-(--f-text-muted-color) hover:text-(--f-text-color) focus:outline-none focus-visible:ring-focus ${interactive ? 'cursor-pointer' : 'pointer-events-none opacity-50 cursor-not-allowed'}`;
  }

  onItemClick(e: Event, item: MenuItem): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    item.command?.({ originalEvent: e, item });
  }
}
