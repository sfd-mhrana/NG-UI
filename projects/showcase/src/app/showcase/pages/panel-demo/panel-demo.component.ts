import { Component, signal } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate';
import {
  AccordionComponent,
  AccordionContentComponent,
  AccordionHeaderComponent,
  AccordionPanelComponent,
  CardComponent,
  FButtonDirective,
  FluidComponent,
  InputTextDirective,
  MenuItem,
  PanelComponent,
  SplitterComponent,
  SplitterPanelComponent,
  StepsComponent,
  TabComponent,
  TabListComponent,
  TabPanelComponent,
  TabPanelsComponent,
  TabsComponent,
  ToolbarComponent,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

@Component({
  selector: 'lib-panel-demo',
  imports: [
    AccordionComponent,
    AccordionContentComponent,
    AccordionHeaderComponent,
    AccordionPanelComponent,
    CardComponent,
    FButtonDirective,
    FluidComponent,
    InputTextDirective,
    PanelComponent,
    SplitterComponent,
    SplitterPanelComponent,
    StepsComponent,
    TabComponent,
    TabListComponent,
    TabPanelComponent,
    TabPanelsComponent,
    TabsComponent,
    ToolbarComponent,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.panel.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.panel.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.panel.card.title' | translate">
        <f-card header="Revenue" subheader="Last 30 days" class="w-full">
          <p class="text-2xl font-bold text-(--f-text-color)">$48,204</p>
        </f-card>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.panel.title' | translate">
        <f-panel header="Advanced settings" [toggleable]="true" class="w-full">
          <p class="text-sm text-(--f-text-muted-color)">Collapsible panel content.</p>
        </f-panel>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.tabs.title' | translate">
        <f-tabs [(value)]="activeTab" class="w-full">
          <f-tablist>
            <f-tab value="0">Overview</f-tab>
            <f-tab value="1">Activity</f-tab>
            <f-tab value="2">Settings</f-tab>
          </f-tablist>
          <f-tabpanels>
            <f-tabpanel value="0"><p class="text-sm text-(--f-text-muted-color)">Overview content.</p></f-tabpanel>
            <f-tabpanel value="1"><p class="text-sm text-(--f-text-muted-color)">Activity content.</p></f-tabpanel>
            <f-tabpanel value="2"><p class="text-sm text-(--f-text-muted-color)">Settings content.</p></f-tabpanel>
          </f-tabpanels>
        </f-tabs>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.accordion.title' | translate">
        <f-accordion class="w-full">
          <f-accordion-panel value="0">
            <f-accordion-header>Section 1</f-accordion-header>
            <f-accordion-content>Content for section 1.</f-accordion-content>
          </f-accordion-panel>
          <f-accordion-panel value="1">
            <f-accordion-header>Section 2</f-accordion-header>
            <f-accordion-content>Content for section 2.</f-accordion-content>
          </f-accordion-panel>
        </f-accordion>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.splitter.title' | translate">
        <f-splitter class="w-full h-40">
          <f-splitter-panel class="p-3 text-sm">Panel A</f-splitter-panel>
          <f-splitter-panel class="p-3 text-sm">Panel B</f-splitter-panel>
        </f-splitter>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.toolbar.title' | translate">
        <f-toolbar class="w-full">
          <div start class="flex gap-2">
            <button fButton size="small" severity="secondary" [outlined]="true">New</button>
            <button fButton size="small" severity="secondary" [outlined]="true">Upload</button>
          </div>
          <div end>
            <button fButton size="small">Save</button>
          </div>
        </f-toolbar>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.steps.title' | translate">
        <f-steps [model]="stepItems" [activeIndex]="1" class="w-full" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.panel.fluid.title' | translate" [description]="'showcase.panel.fluid.description' | translate">
        <f-fluid class="w-56 flex flex-col gap-2">
          <input fInputText placeholder="Full width input" />
          <button fButton size="small" severity="secondary" [outlined]="true">Full width button</button>
        </f-fluid>
      </lib-demo-card>
    </div>
  `,
})
export class PanelDemoComponent {
  readonly activeTab = signal<string | number>('0');

  readonly stepItems: MenuItem[] = [
    { label: 'Details' },
    { label: 'Review' },
    { label: 'Confirm' },
  ];
}
