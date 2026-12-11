import { booleanAttribute, Component, computed, contentChild, contentChildren, effect, input, model, output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { PaginatorComponent, PaginatorState } from '../paginator/paginator.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export type DataViewLayout = 'list' | 'grid';

export interface DataViewLazyLoadEvent {
  first: number;
  rows: number;
  sortField: string | null;
  sortOrder: number;
}

@Component({
  selector: 'f-dataview',
  imports: [UiIconComponent, NgTemplateOutlet, PaginatorComponent],
  host: { '[class]': 'hostClass()' },
  template: `
    <div class="w-full" [style]="style()">
      @if (headerTemplateResolved()) {
        <div class="mb-3">
          <ng-container [ngTemplateOutlet]="headerTemplateResolved()" />
        </div>
      }

      @if (showLayoutToggle()) {
        <div class="flex justify-end gap-1 mb-3">
          <button type="button"
            class="w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer"
            [class]="layout() === 'list' ? 'bg-(--f-content-hover-background) text-(--f-text-color)' : 'text-(--f-text-muted-color) hover:bg-(--f-content-hover-background)'"
            (click)="layout.set('list')"
          ><ui-icon name="list" class="text-sm"></ui-icon></button>
          <button type="button"
            class="w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer"
            [class]="layout() === 'grid' ? 'bg-(--f-content-hover-background) text-(--f-text-color)' : 'text-(--f-text-muted-color) hover:bg-(--f-content-hover-background)'"
            (click)="layout.set('grid')"
          ><ui-icon name="layout-grid" class="text-sm"></ui-icon></button>
        </div>
      }

      @if (loading()) {
        <div class="flex flex-col items-center gap-3 py-16">
          <ui-icon name="loader-circle" [spin]="true" class="text-2xl text-primary/60"></ui-icon>
          <span class="text-sm text-(--f-text-muted-color)">Loading data...</span>
        </div>
      } @else if (displayedValue().length) {
        <div [class]="layout() === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'flex flex-col gap-3'">
          @for (item of displayedValue(); track $index) {
            <ng-container [ngTemplateOutlet]="activeTemplate()" [ngTemplateOutletContext]="{ $implicit: item, layout: layout() }" />
          }
        </div>

        @if (paginator()) {
          <f-paginator
            [rows]="rows()"
            [totalRecords]="effectiveTotalRecords()"
            [first]="first()"
            [rowsPerPageOptions]="rowsPerPageOptions()"
            (onPageChange)="handlePageChange($event)"
          />
        }
      } @else {
        @if (emptyTemplateResolved()) {
          <ng-container [ngTemplateOutlet]="emptyTemplateResolved()" />
        } @else {
          <div class="flex flex-col items-center gap-3 py-16">
            <ui-icon name="inbox" class="text-2xl text-(--f-text-muted-color)"></ui-icon>
            <span class="text-sm text-(--f-text-muted-color)">No records found</span>
          </div>
        }
      }

      @if (footerTemplateResolved()) {
        <div class="mt-3">
          <ng-container [ngTemplateOutlet]="footerTemplateResolved()" />
        </div>
      }
    </div>
  `,
})
export class DataViewComponent<T = unknown> {
  readonly value = input<T[]>([]);
  readonly showLayoutToggle = input(true, { transform: booleanAttribute });
  readonly paginator = input(false, { transform: booleanAttribute });
  readonly rows = model<number>(10);
  readonly rowsPerPageOptions = input<number[]>([]);
  readonly totalRecords = input<number>(0);
  readonly first = model<number>(0);
  readonly sortField = input<string | null>(null);
  readonly sortOrder = input<1 | -1>(1);
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly layout = model<DataViewLayout>('list');

  readonly onPageChange = output<PaginatorState>();
  readonly onLazyLoad = output<DataViewLazyLoadEvent>();

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  private readonly itemTpl = contentChild(TemplateRef);
  private readonly fTemplates = contentChildren(FTemplateDirective);

  readonly listTemplateResolved = computed(
    () => this.fTemplates().find(t => t.fTemplate() === 'list')?.templateRef ?? this.itemTpl() ?? null,
  );
  readonly gridTemplateResolved = computed(
    () => this.fTemplates().find(t => t.fTemplate() === 'grid')?.templateRef ?? this.itemTpl() ?? null,
  );
  readonly headerTemplateResolved = computed(
    () => this.fTemplates().find(t => t.fTemplate() === 'header')?.templateRef ?? null,
  );
  readonly footerTemplateResolved = computed(
    () => this.fTemplates().find(t => t.fTemplate() === 'footer')?.templateRef ?? null,
  );
  readonly emptyTemplateResolved = computed(
    () => this.fTemplates().find(t => t.fTemplate() === 'empty')?.templateRef ?? null,
  );
  readonly activeTemplate = computed(() => (this.layout() === 'grid' ? this.gridTemplateResolved() : this.listTemplateResolved()));

  readonly sortedValue = computed(() => {
    const field = this.sortField();
    if (!field || this.lazy()) return this.value();
    const order = this.sortOrder();
    return [...this.value()].sort((a, b) => {
      const v1 = (a as Record<string, unknown>)?.[field];
      const v2 = (b as Record<string, unknown>)?.[field];
      if (v1 == null && v2 != null) return -1;
      if (v1 != null && v2 == null) return 1;
      if (v1 == null && v2 == null) return 0;
      if (typeof v1 === 'string' && typeof v2 === 'string') return order * v1.localeCompare(v2);
      const n1 = v1 as number;
      const n2 = v2 as number;
      return order * (n1 < n2 ? -1 : n1 > n2 ? 1 : 0);
    });
  });

  readonly displayedValue = computed(() => {
    const data = this.sortedValue();
    if (!this.paginator() || this.lazy()) return data;
    const first = this.first();
    return data.slice(first, first + this.rows());
  });

  readonly effectiveTotalRecords = computed(() => this.totalRecords() || this.value().length);

  constructor() {
    effect(() => {
      if (!this.lazy()) return;
      this.onLazyLoad.emit({
        first: this.first(),
        rows: this.rows(),
        sortField: this.sortField(),
        sortOrder: this.sortOrder(),
      });
    });
  }

  handlePageChange(event: PaginatorState): void {
    this.first.set(event.first);
    this.rows.set(event.rows);
    this.onPageChange.emit(event);
  }
}
