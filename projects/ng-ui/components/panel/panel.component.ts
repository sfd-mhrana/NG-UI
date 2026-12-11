import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

@Component({
  selector: 'f-panel',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: {
    class: 'block',
  },
  template: `
    <div [class]="rootClass()" [style]="style()">
      <div
        class="flex items-center justify-between px-5 py-3.5 bg-(--f-content-hover-background)/80 border-b border-(--f-content-border-color)"
        [class.cursor-pointer]="toggleable()"
        (click)="toggleable() && toggleCollapsed()"
      >
        @if (headerTemplateResolved()) {
          <ng-container [ngTemplateOutlet]="headerTemplateResolved()" />
        } @else {
          <span class="font-semibold text-(--f-text-color) text-sm tracking-tight">{{ header() }}</span>
        }
        <div class="flex items-center gap-1">
          @if (iconsTemplateResolved()) {
            <ng-container [ngTemplateOutlet]="iconsTemplateResolved()" />
          }
          @if (toggleable()) {
            <button
              type="button"
              class="w-6 h-6 flex items-center justify-center rounded-md text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-border-color)/70 transition-all duration-[var(--f-transition-duration)] focus:outline-none focus-visible:ring-focus cursor-pointer"
              [attr.aria-expanded]="!collapsed()"
              [attr.aria-controls]="contentId"
              [attr.aria-label]="header() || null"
              (click)="onToggleIconClick($event)"
            >
              <ui-icon
                [name]="collapsed() ? 'chevron-down' : 'chevron-up'"
                class="text-xs transition-transform duration-[var(--f-transition-duration)]"
              ></ui-icon>
            </button>
          }
        </div>
      </div>
      <div
        [id]="contentId"
        class="grid [transition:grid-template-rows_220ms_ease]"
        [style.grid-template-rows]="collapsed() ? '0fr' : '1fr'"
        role="region"
        [attr.aria-hidden]="collapsed()"
      >
        <div class="overflow-hidden">
          <div class="p-5">
            <ng-content />
          </div>
          @if (footerTemplateResolved()) {
            <div class="px-5 pb-5 pt-3 mt-1 border-t border-(--f-content-border-color)">
              <ng-container [ngTemplateOutlet]="footerTemplateResolved()" />
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PanelComponent {
  private static idCounter = 0;
  protected readonly contentId = `f-panel-content-${++PanelComponent.idCounter}`;

  readonly header = input<string>('');
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onBeforeToggle = output<{ collapsed: boolean }>();
  readonly onAfterToggle = output<{ collapsed: boolean }>();

  readonly headerTemplateRef = contentChild<TemplateRef<unknown>>('header');
  readonly iconsTemplateRef = contentChild<TemplateRef<unknown>>('icons');
  readonly footerTemplateRef = contentChild<TemplateRef<unknown>>('footer');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly rootClass = computed(
    () => `border border-(--f-content-border-color) rounded-lg overflow-hidden shadow-sm ${this.styleClass()}`,
  );

  readonly headerTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.headerTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'header')?.templateRef ?? null,
  );
  readonly iconsTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.iconsTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'icons')?.templateRef ?? null,
  );
  readonly footerTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.footerTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'footer')?.templateRef ?? null,
  );

  toggleCollapsed(): void {
    const next = !this.collapsed();
    this.onBeforeToggle.emit({ collapsed: this.collapsed() });
    this.collapsed.set(next);
    this.onAfterToggle.emit({ collapsed: next });
  }

  onToggleIconClick(event: Event): void {
    event.stopPropagation();
    this.toggleCollapsed();
  }
}
