import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  model,
  OnInit,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import {
  PaginatorComponent,
  PaginatorState,
} from '../paginator/paginator.component';
import {
  ScrollerComponent,
  ScrollerLazyLoadEvent,
} from '../scroller/scroller.component';

export type TableSelectionMode = 'single' | 'multiple' | 'checkbox' | null;
export type TableSortMode = 'single' | 'multiple';
export type TableResponsiveLayout = 'scroll' | 'stack';
export type TableFilterMatchMode =
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'notEquals'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'in';

export interface TableSortMeta {
  field: string;
  order: number;
}

export interface TableFilterMeta {
  value: unknown;
  matchMode: TableFilterMatchMode;
}

export interface TableLazyLoadEvent {
  first: number;
  rows: number;
  sortField?: string;
  sortOrder?: number;
  multiSortMeta?: TableSortMeta[];
  filters?: Record<string, TableFilterMeta>;
  globalFilter?: string;
}

export interface TableSortEvent {
  sortField: string | null;
  sortOrder: number;
  multiSortMeta?: TableSortMeta[];
}

export interface TableRowSelectEvent {
  originalEvent?: Event;
  data: unknown;
  index?: number;
}

export interface TableRowExpandEvent {
  originalEvent?: Event;
  data: unknown;
}

export interface TableFilterEvent {
  filters: Record<string, TableFilterMeta>;
}

export interface TableColResizeEvent {
  element: HTMLElement;
  delta: number;
}

export interface TableRowContextMenuEvent {
  originalEvent: MouseEvent;
  data: unknown;
}

@Component({
  selector: 'f-table',
  imports: [UiIconComponent, NgTemplateOutlet, PaginatorComponent, ScrollerComponent],
  styles: [
    `
      :host ::ng-deep thead tr th {
        padding: 0.8125rem 1rem;
        font-size: 0.875rem;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--f-text-muted-color);
        white-space: nowrap;
        background: transparent;
      }
      :host ::ng-deep tbody tr {
        transition: background-color var(--f-transition-duration) ease;
      }
      :host.row-hover ::ng-deep tbody tr:hover {
        background-color: var(--f-content-hover-background);
      }
      :host ::ng-deep tbody tr td {
        padding: 0.8125rem 1rem;
        color: var(--f-text-color);
        font-size: 0.875rem;
        vertical-align: middle;
      }
      @media (max-width: 640px) {
        :host.f-table-stack ::ng-deep table,
        :host.f-table-stack ::ng-deep thead,
        :host.f-table-stack ::ng-deep tbody,
        :host.f-table-stack ::ng-deep tr {
          display: block;
          width: 100%;
        }
        :host.f-table-stack ::ng-deep thead {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
        }
        :host.f-table-stack ::ng-deep tbody tr {
          margin-bottom: 0.75rem;
          border: 1px solid var(--f-content-border-color);
          border-radius: 0.5rem;
          padding: 0.375rem 0;
        }
        :host.f-table-stack ::ng-deep tbody tr td {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          border: none;
        }
      }
    `,
  ],
  host: {
    '[class.row-hover]': 'rowHover()',
    '[class.f-table-stack]': "responsiveLayout() === 'stack'",
    '[class]': 'hostClass()',
  },
  template: `
    <div
      class="w-full rounded-lg border border-(--f-content-border-color) bg-(--f-content-background) shadow-sm"
    >
      @if (captionTemplate() || globalFilterFields().length > 0) {
        <div
          class="p-2 border-b border-(--f-content-border-color) flex items-center justify-between gap-2 flex-wrap"
        >
          @if (captionTemplate()) {
            <ng-container [ngTemplateOutlet]="captionTemplate()" />
          }
          @if (globalFilterFields().length > 0) {
            <div
              class="flex items-center gap-2 px-2 py-1.5 max-w-xs bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color) ml-auto"
            >
              <ui-icon
                name="search"
                class="text-xs text-(--f-text-muted-color) shrink-0"
              ></ui-icon>
              <input
                type="text"
                class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
                placeholder="Search..."
                [value]="filterText()"
                (input)="filterGlobal($any($event.target).value)"
              />
            </div>
          }
        </div>
      }
      @if (loading()) {
        @if (loadingBodyTemplate()) {
          <table role="table" [attr.aria-busy]="true" class="w-full text-sm text-left border-collapse">
            <thead class="bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">
              @if (headerTemplate()) {
                <ng-container [ngTemplateOutlet]="headerTemplate()" />
              }
            </thead>
            <tbody class="divide-y divide-(--f-content-border-color)">
              <ng-container [ngTemplateOutlet]="loadingBodyTemplate()" />
            </tbody>
          </table>
        } @else {
          <div
            class="flex flex-col items-center justify-center py-20 text-(--f-text-muted-color) gap-3"
          >
            <ui-icon
              name="loader-circle"
              [spin]="true"
              class="text-2xl text-primary/60"
            ></ui-icon>
            <span class="text-sm text-(--f-text-muted-color)"
              >Loading data...</span
            >
          </div>
        }
      } @else if (virtualScroll() && scrollable()) {
        <table role="table" class="w-full text-sm text-left border-collapse" [style]="virtualTableStyle()">
          <thead
            class="bg-(--f-content-hover-background) border-b border-(--f-content-border-color)"
          >
            @if (headerTemplate()) {
              <ng-container [ngTemplateOutlet]="headerTemplate()" />
            }
          </thead>
        </table>
        @if (virtualRows().length > 0) {
          <f-scroller
            [items]="virtualRows()"
            [itemSize]="virtualScrollItemSize()"
            [scrollHeight]="scrollHeight()"
            [lazy]="lazy()"
            [loading]="false"
            (onLazyLoad)="onScrollerLazyLoad($event)"
          >
            <ng-template let-row let-i="index">
              <table role="table" class="w-full text-sm text-left border-collapse" [style]="virtualTableStyle()">
                <tbody class="divide-y divide-(--f-content-border-color)">
                  @if (bodyTemplate()) {
                    <ng-container
                      [ngTemplateOutlet]="bodyTemplate()"
                      [ngTemplateOutletContext]="{ $implicit: row, rowIndex: i }"
                    />
                  }
                </tbody>
              </table>
            </ng-template>
          </f-scroller>
        } @else {
          @if (emptyTemplate()) {
            <ng-container [ngTemplateOutlet]="emptyTemplate()" />
          } @else {
            <div class="text-center py-16 text-(--f-text-muted-color)">No records found</div>
          }
        }
      } @else {
        <div
          [class]="scrollable() ? 'overflow-auto' : 'overflow-x-auto'"
          [style]="scrollContainerStyle()"
        >
          <table
            role="table"
            class="w-full text-sm text-left border-collapse"
            [style]="normalTableStyle()"
          >
            <thead
              class="bg-(--f-content-hover-background) border-b border-(--f-content-border-color)"
              [class.sticky]="scrollable()"
              [class.top-0]="scrollable()"
              [class.z-10]="scrollable()"
            >
              @if (headerTemplate()) {
                <ng-container [ngTemplateOutlet]="headerTemplate()" />
              }
            </thead>
            <tbody class="divide-y divide-(--f-content-border-color)">
              @if (pageRows().length > 0) {
                @for (
                  row of pageRows();
                  track trackByRow($index, row);
                  let i = $index
                ) {
                  @if (bodyTemplate()) {
                    <ng-container
                      [ngTemplateOutlet]="bodyTemplate()"
                      [ngTemplateOutletContext]="{ $implicit: row, rowIndex: i }"
                    />
                  }
                  @if (rowExpansionTemplate() && isRowExpanded(row)) {
                    <ng-container
                      [ngTemplateOutlet]="rowExpansionTemplate()"
                      [ngTemplateOutletContext]="{ $implicit: row, rowIndex: i }"
                    />
                  }
                }
              } @else {
                @if (emptyTemplate()) {
                  <ng-container [ngTemplateOutlet]="emptyTemplate()" />
                } @else {
                  <tr>
                    <td
                      [attr.colspan]="100"
                      class="text-center py-16 text-(--f-text-muted-color)"
                    >
                      <div class="flex flex-col items-center gap-3">
                        <div
                          class="w-12 h-12 rounded-full bg-(--f-content-hover-background) flex items-center justify-center"
                        >
                          <ui-icon
                            name="inbox"
                            class="text-xl text-(--f-text-muted-color)"
                          ></ui-icon>
                        </div>
                        <div>
                          <p
                            class="text-sm font-medium text-(--f-text-muted-color)"
                          >
                            No records found
                          </p>
                          <p class="text-xs text-(--f-text-muted-color) mt-0.5">
                            Try adjusting your filters
                          </p>
                        </div>
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
            @if (footerTemplate()) {
              <tfoot class="border-t border-(--f-content-border-color)">
                <ng-container [ngTemplateOutlet]="footerTemplate()" />
              </tfoot>
            }
          </table>
        </div>
      }
      @if (paginator() && effectiveTotalRecords() > 0) {
        <div class="border-t border-(--f-content-border-color) px-4 flex items-center gap-2">
          @if (paginatorLeftTemplate()) {
            <ng-container [ngTemplateOutlet]="paginatorLeftTemplate()" />
          }
          <f-paginator
            class="flex-1"
            [first]="currentFirst()"
            [rows]="currentRows()"
            [totalRecords]="effectiveTotalRecords()"
            [rowsPerPageOptions]="rowsPerPageOptions()"
            [showCurrentPageReport]="showCurrentPageReport()"
            [currentPageReportTemplate]="currentPageReportTemplate()"
            (onPageChange)="handlePageChange($event)"
          />
          @if (paginatorRightTemplate()) {
            <ng-container [ngTemplateOutlet]="paginatorRightTemplate()" />
          }
        </div>
      }
    </div>
  `,
})
export class TableComponent implements OnInit {
  readonly value = input<unknown[] | null>(null);
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly rows = input<number>(10);
  readonly totalRecords = input<number>(0);
  readonly rowHover = input(false, { transform: booleanAttribute });
  readonly dataKey = input<string>('id');
  readonly scrollable = input(false, { transform: booleanAttribute });
  readonly scrollHeight = input<string>('28rem');
  readonly paginator = input(false, { transform: booleanAttribute });
  readonly first = input<number>(0);
  readonly rowsPerPageOptions = input<number[]>([]);
  readonly showCurrentPageReport = input(false, {
    transform: booleanAttribute,
  });
  readonly currentPageReportTemplate = input<string>('');
  readonly tableStyle = input<Record<string, string> | null>(null);
  readonly styleClass = input<string>('');
  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);
  readonly globalFilterFields = input<string[]>([]);
  readonly filterDelay = input<number>(300);
  readonly responsiveLayout = input<TableResponsiveLayout>('scroll');

  readonly selectionMode = input<TableSelectionMode>(null);
  readonly sortMode = input<TableSortMode>('single');
  readonly rowExpandMode = input<'multiple' | 'single'>('multiple');
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  readonly rowStyleClass = input<
    ((row: unknown, index: number) => string) | null
  >(null);

  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(46);

  readonly sortField = model<string | null>(null);
  readonly sortOrder = model<number>(1);
  readonly multiSortMeta = model<TableSortMeta[]>([]);
  readonly filters = model<Record<string, TableFilterMeta>>({});
  readonly selection = model<unknown>(null);
  readonly expandedRowKeys = model<Record<string, boolean>>({});
  readonly contextMenuSelection = model<unknown>(null);

  readonly onLazyLoad = output<TableLazyLoadEvent>();
  readonly onSort = output<TableSortEvent>();
  readonly onFilter = output<TableFilterEvent>();
  readonly onRowSelect = output<TableRowSelectEvent>();
  readonly onRowUnselect = output<TableRowSelectEvent>();
  readonly onSelectAllChange = output<{ checked: boolean }>();
  readonly onRowExpand = output<TableRowExpandEvent>();
  readonly onRowCollapse = output<TableRowExpandEvent>();
  readonly onColResize = output<TableColResizeEvent>();
  readonly onRowContextMenu = output<TableRowContextMenuEvent>();

  readonly headerTemplate = contentChild<TemplateRef<unknown>>('header');
  readonly bodyTemplate = contentChild<TemplateRef<unknown>>('body');
  readonly emptyTemplate = contentChild<TemplateRef<unknown>>('emptymessage');
  readonly captionTemplate = contentChild<TemplateRef<unknown>>('caption');
  readonly footerTemplate = contentChild<TemplateRef<unknown>>('footer');
  readonly loadingBodyTemplate =
    contentChild<TemplateRef<unknown>>('loadingbody');
  readonly paginatorLeftTemplate =
    contentChild<TemplateRef<unknown>>('paginatorleft');
  readonly paginatorRightTemplate =
    contentChild<TemplateRef<unknown>>('paginatorright');
  readonly rowExpansionTemplate =
    contentChild<TemplateRef<unknown>>('rowexpansion');

  private readonly destroyRef = inject(DestroyRef);

  private readonly _currentFirst = signal(0);
  private readonly _currentRows = signal(10);
  readonly currentFirst = this._currentFirst.asReadonly();
  readonly currentRows = this._currentRows.asReadonly();

  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();

  private filterInputTimeout: ReturnType<typeof setTimeout> | undefined;
  private resizeCleanup: (() => void) | null = null;

  readonly scrollContainerStyle = computed<Record<string, string> | null>(
    () => (this.scrollable() ? { 'max-height': this.scrollHeight() } : null),
  );

  readonly normalTableStyle = computed<Record<string, string> | null>(() => {
    const base = this.tableStyle() ?? {};
    return this.resizableColumns()
      ? { 'table-layout': 'fixed', ...base }
      : Object.keys(base).length
        ? base
        : null;
  });

  readonly virtualTableStyle = computed<Record<string, string>>(() => ({
    'table-layout': 'fixed',
    width: '100%',
    ...(this.tableStyle() ?? {}),
  }));

  readonly columnFilteredValue = computed(() => {
    const rows = this.value() ?? [];
    if (this.lazy()) return rows;
    const filters = this.filters();
    const entries = Object.entries(filters).filter(
      ([, f]) => f.value !== null && f.value !== undefined && f.value !== '',
    );
    if (!entries.length) return rows;
    return rows.filter((row) =>
      entries.every(([field, f]) =>
        this.matchValue(
          (row as Record<string, unknown>)?.[field],
          f.value,
          f.matchMode,
        ),
      ),
    );
  });

  readonly filteredValue = computed(() => {
    const rows = this.columnFilteredValue();
    const fields = this.globalFilterFields();
    const query = this.filterText().trim().toLowerCase();
    if (!fields.length || !query) return rows;
    return rows.filter((row) =>
      fields.some((field) => {
        const val = (row as Record<string, unknown>)?.[field];
        return val != null && String(val).toLowerCase().includes(query);
      }),
    );
  });

  readonly sortedValue = computed(() => {
    const rows = this.filteredValue();
    if (this.lazy()) return rows;
    if (this.sortMode() === 'multiple') {
      const metas = this.multiSortMeta();
      if (!metas.length) return rows;
      return [...rows].sort((a, b) => {
        for (const meta of metas) {
          const result =
            this.compareValues(
              (a as Record<string, unknown>)?.[meta.field],
              (b as Record<string, unknown>)?.[meta.field],
            ) * meta.order;
          if (result !== 0) return result;
        }
        return 0;
      });
    }
    const field = this.sortField();
    if (!field) return rows;
    const order = this.sortOrder();
    return [...rows].sort(
      (a, b) =>
        this.compareValues(
          (a as Record<string, unknown>)?.[field],
          (b as Record<string, unknown>)?.[field],
        ) * order,
    );
  });

  readonly effectiveTotalRecords = computed(() =>
    this.lazy() ? this.totalRecords() : this.filteredValue().length,
  );

  readonly pageRows = computed(() => {
    const rows = this.sortedValue();
    if (this.lazy() || !this.paginator()) return rows;
    const start = this.currentFirst();
    return rows.slice(start, start + this.currentRows());
  });

  readonly virtualRows = computed(() => this.sortedValue());

  readonly allSelected = computed(() => {
    const rows = this.sortedValue();
    if (!rows.length) return false;
    const sel = this.selection();
    const selArr = Array.isArray(sel) ? sel : [];
    return rows.every((row) => selArr.some((s) => this.rowsEqual(s, row)));
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.filterInputTimeout);
      this.resizeCleanup?.();
    });
  }

  ngOnInit(): void {
    this._currentFirst.set(this.first());
    this._currentRows.set(this.rows());
    if (this.lazy()) {
      this.onLazyLoad.emit(this.buildLazyEvent(this.first(), this.rows()));
    }
  }

  filterGlobal(v: string): void {
    this._filterText.set(v);
    clearTimeout(this.filterInputTimeout);
    this.filterInputTimeout = setTimeout(() => {
      this._currentFirst.set(0);
      if (this.lazy()) {
        this.onLazyLoad.emit(
          this.buildLazyEvent(0, this.currentRows()),
        );
      }
    }, this.filterDelay());
  }

  filter(
    value: unknown,
    field: string,
    matchMode: TableFilterMatchMode = 'contains',
  ): void {
    clearTimeout(this.filterInputTimeout);
    this.filterInputTimeout = setTimeout(
      () => this.applyFilter(value, field, matchMode),
      this.filterDelay(),
    );
  }

  clearFilter(field: string): void {
    const next = { ...this.filters() };
    delete next[field];
    this.filters.set(next);
  }

  clear(): void {
    this.sortField.set(null);
    this.sortOrder.set(1);
    this.multiSortMeta.set([]);
    this.filters.set({});
    this._filterText.set('');
    this._currentFirst.set(this.first());
    this.selection.set(
      this.selectionMode() === 'multiple' || this.selectionMode() === 'checkbox'
        ? []
        : null,
    );
  }

  trackByRow(index: number, row: unknown): unknown {
    const key = this.dataKey();
    const value = (row as Record<string, unknown>)?.[key];
    return value ?? index;
  }

  handlePageChange(event: PaginatorState): void {
    this._currentFirst.set(event.first);
    this._currentRows.set(event.rows);
    if (this.lazy()) {
      this.onLazyLoad.emit(this.buildLazyEvent(event.first, event.rows));
    }
  }

  onScrollerLazyLoad(event: ScrollerLazyLoadEvent): void {
    if (!this.lazy()) return;
    this.onLazyLoad.emit(
      this.buildLazyEvent(event.first, event.last - event.first),
    );
  }

  sort(field: string, event?: MouseEvent): void {
    if (!field) return;

    if (this.sortMode() === 'multiple') {
      const additive = !!(event && (event.metaKey || event.ctrlKey));
      const current = [...this.multiSortMeta()];
      const idx = current.findIndex((m) => m.field === field);

      if (!additive) {
        if (current.length === 1 && idx === 0 && current[0].order === 1) {
          current[0] = { field, order: -1 };
        } else if (
          current.length === 1 &&
          idx === 0 &&
          current[0].order === -1
        ) {
          current.length = 0;
        } else {
          current.length = 0;
          current.push({ field, order: 1 });
        }
      } else if (idx > -1) {
        if (current[idx].order === 1) current[idx] = { field, order: -1 };
        else current.splice(idx, 1);
      } else {
        current.push({ field, order: 1 });
      }

      this.multiSortMeta.set(current);
      this.onSort.emit({
        sortField: field,
        sortOrder: current.find((m) => m.field === field)?.order ?? 0,
        multiSortMeta: current,
      });
    } else {
      if (this.sortField() !== field) {
        this.sortField.set(field);
        this.sortOrder.set(1);
      } else if (this.sortOrder() === 1) {
        this.sortOrder.set(-1);
      } else {
        this.sortField.set(null);
        this.sortOrder.set(1);
      }

      this.onSort.emit({
        sortField: this.sortField(),
        sortOrder: this.sortOrder(),
      });
    }

    if (this.lazy()) {
      this.onLazyLoad.emit(
        this.buildLazyEvent(this.currentFirst(), this.currentRows()),
      );
    }
  }

  isSelected(row: unknown): boolean {
    const sel = this.selection();
    if (sel == null) return false;
    if (Array.isArray(sel)) return sel.some((r) => this.rowsEqual(r, row));
    return this.rowsEqual(sel, row);
  }

  toggleRowSelection(row: unknown, event?: Event): void {
    const mode = this.selectionMode();
    if (!mode) return;

    if (mode === 'single') {
      const already = this.isSelected(row);
      this.selection.set(already ? null : row);
      if (already) this.onRowUnselect.emit({ originalEvent: event, data: row });
      else this.onRowSelect.emit({ originalEvent: event, data: row });
      return;
    }

    const current = Array.isArray(this.selection())
      ? [...(this.selection() as unknown[])]
      : [];
    const idx = current.findIndex((r) => this.rowsEqual(r, row));
    if (idx > -1) {
      current.splice(idx, 1);
      this.selection.set(current);
      this.onRowUnselect.emit({ originalEvent: event, data: row });
    } else {
      current.push(row);
      this.selection.set(current);
      this.onRowSelect.emit({ originalEvent: event, data: row });
    }
  }

  toggleAll(event?: Event): void {
    const checked = !this.allSelected();
    this.selection.set(checked ? [...this.sortedValue()] : []);
    this.onSelectAllChange.emit({ checked });
    void event;
  }

  isRowExpanded(row: unknown): boolean {
    return !!this.expandedRowKeys()[this.rowKey(row)];
  }

  toggleRow(row: unknown): void {
    const key = this.rowKey(row);
    const next = { ...this.expandedRowKeys() };
    if (next[key]) {
      delete next[key];
      this.onRowCollapse.emit({ data: row });
    } else {
      if (this.rowExpandMode() === 'single') {
        for (const k of Object.keys(next)) delete next[k];
      }
      next[key] = true;
      this.onRowExpand.emit({ data: row });
    }
    this.expandedRowKeys.set(next);
  }

  getRowStyleClass(row: unknown, index: number): string {
    const fn = this.rowStyleClass();
    return fn ? fn(row, index) : '';
  }

  onRowContextMenuHandler(event: MouseEvent, row: unknown): void {
    event.preventDefault();
    this.contextMenuSelection.set(row);
    this.onRowContextMenu.emit({ originalEvent: event, data: row });
  }

  startResize(event: MouseEvent): void {
    if (!this.resizableColumns()) return;
    const handle = event.currentTarget as HTMLElement;
    const th = handle.closest('th');
    if (!th) return;

    event.preventDefault();
    const startX = event.pageX;
    const startWidth = th.offsetWidth;

    const onMove = (e: MouseEvent) => {
      th.style.width = `${Math.max(40, startWidth + (e.pageX - startX))}px`;
    };
    const onUp = (e: MouseEvent) => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      this.resizeCleanup = null;
      this.onColResize.emit({ element: th, delta: e.pageX - startX });
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    this.resizeCleanup = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }

  private applyFilter(
    value: unknown,
    field: string,
    matchMode: TableFilterMatchMode,
  ): void {
    const next = { ...this.filters() };
    if (value === '' || value == null) delete next[field];
    else next[field] = { value, matchMode };
    this.filters.set(next);
    this._currentFirst.set(0);
    this.onFilter.emit({ filters: next });
    if (this.lazy()) {
      this.onLazyLoad.emit(this.buildLazyEvent(0, this.currentRows()));
    }
  }

  private rowKey(row: unknown): string {
    const key = this.dataKey();
    const value = (row as Record<string, unknown>)?.[key];
    return value != null ? String(value) : '';
  }

  private rowsEqual(a: unknown, b: unknown): boolean {
    const key = this.dataKey();
    const av = (a as Record<string, unknown>)?.[key];
    const bv = (b as Record<string, unknown>)?.[key];
    return av !== undefined && av === bv;
  }

  private buildLazyEvent(first: number, rows: number): TableLazyLoadEvent {
    const field = this.sortField();
    const multi = this.multiSortMeta();
    const filters = this.filters();
    return {
      first,
      rows,
      ...(field ? { sortField: field, sortOrder: this.sortOrder() } : {}),
      ...(this.sortMode() === 'multiple' && multi.length
        ? { multiSortMeta: multi }
        : {}),
      ...(Object.keys(filters).length ? { filters } : {}),
      ...(this.filterText() ? { globalFilter: this.filterText() } : {}),
    };
  }

  private matchValue(
    value: unknown,
    filterValue: unknown,
    matchMode: TableFilterMatchMode,
  ): boolean {
    if (filterValue == null || filterValue === '') return true;
    if (matchMode === 'in' && Array.isArray(filterValue)) {
      return filterValue.includes(value);
    }
    const a = value == null ? '' : value;
    switch (matchMode) {
      case 'equals':
        return this.compareValues(a, filterValue) === 0;
      case 'notEquals':
        return this.compareValues(a, filterValue) !== 0;
      case 'lt':
        return this.compareValues(a, filterValue) < 0;
      case 'lte':
        return this.compareValues(a, filterValue) <= 0;
      case 'gt':
        return this.compareValues(a, filterValue) > 0;
      case 'gte':
        return this.compareValues(a, filterValue) >= 0;
      case 'startsWith':
        return String(a)
          .toLowerCase()
          .startsWith(String(filterValue).toLowerCase());
      case 'endsWith':
        return String(a)
          .toLowerCase()
          .endsWith(String(filterValue).toLowerCase());
      case 'notContains':
        return !String(a)
          .toLowerCase()
          .includes(String(filterValue).toLowerCase());
      case 'contains':
      default:
        return String(a)
          .toLowerCase()
          .includes(String(filterValue).toLowerCase());
    }
  }

  private compareValues(a: unknown, b: unknown): number {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (a instanceof Date && b instanceof Date)
      return a.getTime() - b.getTime();
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  }
}
