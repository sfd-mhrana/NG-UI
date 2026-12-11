import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../i18n/translate';
import { TagComponent, UiIconComponent } from '@flusys/ng-ui';

interface CategoryCard {
  titleKey: string;
  descriptionKey: string;
  icon: string;
  link: string;
  count: number;
}

@Component({
  selector: 'lib-showcase-index',
  imports: [TagComponent, UiIconComponent, RouterLink, TranslatePipe],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.index.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">
        {{ 'showcase.index.subtitle' | translate }}
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      @for (category of categories; track category.link) {
        <a [routerLink]="category.link" class="block">
          <div class="card !p-5 !mb-0 h-full hover:shadow-md transition-shadow duration-[var(--f-transition-duration)] border border-(--f-content-border-color)">
            <div class="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
              <ui-icon [name]="category.icon" class="text-primary text-lg"></ui-icon>
            </div>
            <h3 class="text-sm font-semibold text-(--f-text-color)">{{ category.titleKey | translate }}</h3>
            <p class="text-xs text-(--f-text-muted-color) mt-1">{{ category.descriptionKey | translate }}</p>
            <div class="mt-3">
              <f-tag [value]="category.count + ' components'" severity="secondary" />
            </div>
          </div>
        </a>
      }
    </div>
  `,
})
export class ShowcaseIndexComponent {
  readonly categories: CategoryCard[] = [
    { titleKey: 'showcase.index.display.title', descriptionKey: 'showcase.index.display.description', icon: 'layout-grid', link: 'display', count: 19 },
    { titleKey: 'showcase.index.menu.title', descriptionKey: 'showcase.index.menu.description', icon: 'menu', link: 'menu', count: 11 },
    { titleKey: 'showcase.index.form.title', descriptionKey: 'showcase.index.form.description', icon: 'list-checks', link: 'form', count: 29 },
    { titleKey: 'showcase.index.overlay.title', descriptionKey: 'showcase.index.overlay.description', icon: 'square-stack', link: 'overlay', count: 13 },
    { titleKey: 'showcase.index.data.title', descriptionKey: 'showcase.index.data.description', icon: 'table', link: 'data', count: 14 },
    { titleKey: 'showcase.index.panel.title', descriptionKey: 'showcase.index.panel.description', icon: 'layout-panel-top', link: 'panel', count: 14 },
    { titleKey: 'showcase.index.media.title', descriptionKey: 'showcase.index.media.description', icon: 'image', link: 'media', count: 5 },
    { titleKey: 'showcase.index.misc.title', descriptionKey: 'showcase.index.misc.description', icon: 'sparkles', link: 'misc', count: 7 },
  ];
}
