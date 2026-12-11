import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  FButtonDirective,
  PRESET_NAMES,
  PRIMARY_PALETTES,
  PresetName,
  SelectComponent,
  UiIconComponent,
  applyTheme,
} from '@flusys/ng-ui';
import { TranslatePipe } from './i18n/translate';

interface NavItem {
  labelKey: string;
  icon: string;
  link: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, SelectComponent, FButtonDirective, UiIconComponent, TranslatePipe],
  template: `
    <div class="min-h-screen flex">
      <aside class="w-60 shrink-0 border-r border-(--f-content-border-color) bg-(--f-content-background) sticky top-0 h-screen overflow-y-auto p-4">
        <a routerLink="/" class="flex items-center gap-2 mb-6 text-(--f-text-color)">
          <ui-icon name="component" class="text-primary text-xl" />
          <span class="font-bold">ng-ui Showcase</span>
        </a>
        <nav class="flex flex-col gap-1">
          @for (item of nav; track item.link) {
            <a
              [routerLink]="item.link"
              routerLinkActive="bg-primary/10 text-primary font-semibold"
              [routerLinkActiveOptions]="{ exact: item.link === '/' }"
              class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-(--f-text-color) hover:bg-(--f-surface-100) dark:hover:bg-(--f-surface-800)"
            >
              <ui-icon [name]="item.icon" />
              {{ item.labelKey | translate }}
            </a>
          }
        </nav>
      </aside>

      <div class="flex-1 min-w-0 flex flex-col">
        <header class="flex flex-wrap items-center justify-end gap-3 px-6 py-3 border-b border-(--f-content-border-color) bg-(--f-content-background) sticky top-0 z-10">
          <f-select [options]="presetOptions" [(ngModel)]="preset" (onChange)="applyCurrentTheme()" class="w-32" />
          <f-select [options]="primaryOptions" [(ngModel)]="primary" (onChange)="applyCurrentTheme()" [filter]="true" class="w-40" />
          <button fButton severity="secondary" [text]="true" [rounded]="true" (click)="toggleDark()" [attr.aria-label]="'Toggle dark mode'">
            <ui-icon [name]="dark() ? 'sun' : 'moon'" />
          </button>
        </header>
        <main class="p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class App {
  private readonly document = inject(DOCUMENT);

  readonly nav: NavItem[] = [
    { labelKey: 'showcase.index.title', icon: 'house', link: '/' },
    { labelKey: 'showcase.index.display.title', icon: 'layout-grid', link: '/display' },
    { labelKey: 'showcase.index.menu.title', icon: 'menu', link: '/menu' },
    { labelKey: 'showcase.index.form.title', icon: 'list-checks', link: '/form' },
    { labelKey: 'showcase.index.overlay.title', icon: 'square-stack', link: '/overlay' },
    { labelKey: 'showcase.index.data.title', icon: 'table', link: '/data' },
    { labelKey: 'showcase.index.panel.title', icon: 'layout-panel-top', link: '/panel' },
    { labelKey: 'showcase.index.media.title', icon: 'image', link: '/media' },
    { labelKey: 'showcase.index.misc.title', icon: 'sparkles', link: '/misc' },
  ];

  readonly presetOptions = PRESET_NAMES.map((name) => ({ label: name, value: name }));
  readonly primaryOptions = ['noir', ...Object.keys(PRIMARY_PALETTES)].map((name) => ({ label: name, value: name }));

  preset: PresetName = 'Aura';
  primary = 'emerald';
  private readonly _dark = signal(false);
  readonly dark = this._dark.asReadonly();

  toggleDark(): void {
    this._dark.update((dark) => !dark);
    this.document.documentElement.classList.toggle('app-dark', this._dark());
    this.applyCurrentTheme();
  }

  applyCurrentTheme(): void {
    applyTheme({ preset: this.preset, primary: this.primary, darkTheme: this._dark() });
  }
}
