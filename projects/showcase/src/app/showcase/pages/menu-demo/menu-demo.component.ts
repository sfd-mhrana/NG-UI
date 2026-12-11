import { Component } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate';
import {
  BreadcrumbComponent,
  ContextMenuComponent,
  DockComponent,
  FButtonDirective,
  MegaMenuComponent,
  MenubarComponent,
  MenuComponent,
  MenuItem,
  PanelMenuComponent,
  SpeedDialComponent,
  SplitButtonComponent,
  TieredMenuComponent,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

@Component({
  selector: 'lib-menu-demo',
  imports: [
    BreadcrumbComponent,
    ContextMenuComponent,
    DockComponent,
    FButtonDirective,
    MegaMenuComponent,
    MenubarComponent,
    MenuComponent,
    PanelMenuComponent,
    SpeedDialComponent,
    SplitButtonComponent,
    TieredMenuComponent,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.menu.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.menu.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.menu.menuInline.title' | translate">
        <f-menu [model]="items" class="w-56" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.menuPopup.title' | translate">
        <button fButton size="small" severity="secondary" [outlined]="true" (click)="popupMenu.toggle($event)">
          Open menu
        </button>
        <f-menu #popupMenu [model]="items" [popup]="true" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.menubar.title' | translate">
        <f-menubar [model]="items" class="w-full" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.tieredmenu.title' | translate">
        <f-tieredmenu [model]="tieredItems" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.contextmenu.title' | translate" [description]="'showcase.menu.contextmenu.description' | translate">
        <div class="w-full h-24 border border-dashed border-(--f-content-border-color) rounded-lg flex items-center justify-center text-sm text-(--f-text-muted-color)" (contextmenu)="ctxMenu.show($event)">
          Right-click here
        </div>
        <f-contextmenu #ctxMenu [model]="items" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.megamenu.title' | translate">
        <f-megamenu [model]="megaItems" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.panelmenu.title' | translate">
        <f-panelmenu [model]="tieredItems" class="w-64" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.breadcrumb.title' | translate">
        <f-breadcrumb [model]="breadcrumbItems" [home]="{ icon: 'home', command: noop }" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.speeddial.title' | translate">
        <div class="h-32 relative w-full flex items-end justify-center">
          <f-speeddial [model]="items" icon="plus" direction="up" />
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.dock.title' | translate">
        <f-dock [model]="dockItems" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.menu.splitbutton.title' | translate">
        <f-splitbutton label="Save" [model]="splitItems" (onClick)="noop()" />
      </lib-demo-card>
    </div>
  `,
})
export class MenuDemoComponent {
  readonly noop = (): void => {};

  readonly items: MenuItem[] = [
    { label: 'New', icon: 'plus', command: this.noop },
    { label: 'Edit', icon: 'pencil', command: this.noop },
    { separator: true },
    { label: 'Delete', icon: 'trash', command: this.noop },
  ];

  readonly tieredItems: MenuItem[] = [
    {
      label: 'File', icon: 'file',
      items: [
        { label: 'New', icon: 'plus', command: this.noop },
        { label: 'Open', icon: 'folder-open', command: this.noop },
      ],
    },
    {
      label: 'Edit', icon: 'pencil',
      items: [
        { label: 'Undo', icon: 'undo', command: this.noop },
        { label: 'Redo', icon: 'redo', command: this.noop },
      ],
    },
    { label: 'Settings', icon: 'settings', command: this.noop },
  ];

  readonly megaItems: MenuItem[] = [
    {
      label: 'Products',
      items: [
        { label: 'Hardware', items: [{ label: 'Laptops', command: this.noop }, { label: 'Monitors', command: this.noop }] },
        { label: 'Software', items: [{ label: 'IDEs', command: this.noop }, { label: 'OS', command: this.noop }] },
      ],
    },
    {
      label: 'Company',
      items: [
        { label: 'About', items: [{ label: 'Team', command: this.noop }, { label: 'Careers', command: this.noop }] },
      ],
    },
  ];

  readonly breadcrumbItems: MenuItem[] = [
    { label: 'Components', command: this.noop },
    { label: 'Menu', command: this.noop },
  ];

  readonly splitItems: MenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: this.noop },
    { label: 'Save as template', icon: 'copy', command: this.noop },
    { separator: true },
    { label: 'Delete', icon: 'trash', command: this.noop },
  ];

  readonly dockItems: MenuItem[] = [
    { label: 'Finder', icon: 'folder', command: this.noop },
    { label: 'Mail', icon: 'mail', command: this.noop },
    { label: 'Calendar', icon: 'calendar', command: this.noop },
    { label: 'Settings', icon: 'settings', command: this.noop },
  ];
}
