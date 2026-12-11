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
  selector: 'f-fieldset',
  imports: [UiIconComponent, NgTemplateOutlet],
  template: `
    <fieldset [class]="rootClass()" [style]="style()">
      <legend
        class="px-2 text-sm font-semibold text-(--f-text-color) flex items-center gap-2 rounded-md focus:outline-none focus-visible:ring-focus"
        [class.cursor-pointer]="toggleable()"
        [attr.tabindex]="toggleable() ? 0 : null"
        [attr.role]="toggleable() ? 'button' : null"
        [attr.aria-expanded]="toggleable() ? !collapsed() : null"
        [attr.aria-controls]="toggleable() ? contentId : null"
        (click)="toggleable() && toggleCollapsed()"
        (keydown.enter)="toggleable() && toggleCollapsed()"
        (keydown.space)="onSpace($event)"
      >
        @if (toggleable()) {
          <ui-icon
            name="chevron-right"
            class="text-xs transition-transform duration-150"
            [class.rotate-90]="!collapsed()"
          ></ui-icon>
        }
        @if (legendTemplateResolved()) {
          <ng-container [ngTemplateOutlet]="legendTemplateResolved()" />
        } @else {
          {{ legend() }}
        }
      </legend>
      <div
        [id]="contentId"
        class="grid [transition:grid-template-rows_220ms_ease]"
        [style.grid-template-rows]="collapsed() ? '0fr' : '1fr'"
        role="region"
        [attr.aria-hidden]="collapsed()"
      >
        <div class="overflow-hidden">
          <div class="pt-2">
            <ng-content />
          </div>
        </div>
      </div>
    </fieldset>
  `,
  host: {
    class: 'block',
  },
})
export class FieldsetComponent {
  private static idCounter = 0;
  protected readonly contentId = `f-fieldset-content-${++FieldsetComponent.idCounter}`;

  readonly legend = input<string>('');
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onBeforeToggle = output<{ collapsed: boolean }>();
  readonly onAfterToggle = output<{ collapsed: boolean }>();

  readonly legendTemplateRef = contentChild<TemplateRef<unknown>>('legend');
  readonly fTemplates = contentChildren(FTemplateDirective);
  readonly legendTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.legendTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'legend')?.templateRef ?? null,
  );

  readonly rootClass = computed(
    () => `border border-(--f-content-border-color) rounded-lg p-4 pt-0 ${this.styleClass()}`,
  );

  toggleCollapsed(): void {
    const next = !this.collapsed();
    this.onBeforeToggle.emit({ collapsed: this.collapsed() });
    this.collapsed.set(next);
    this.onAfterToggle.emit({ collapsed: next });
  }

  onSpace(event: Event): void {
    if (!this.toggleable()) return;
    event.preventDefault();
    this.toggleCollapsed();
  }
}
