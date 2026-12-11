import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, computed, contentChild, effect, inject, input, model, OnInit, output, signal, TemplateRef, untracked, Service } from '@angular/core';
import { TreeNode } from '../../interfaces/tree-node';
import { UiIconComponent } from '../icon/ui-icon.component';
import {
  PaginatorComponent,
  PaginatorState,
} from '../paginator/paginator.component';
import {
  ScrollerComponent,
  ScrollerLazyLoadEvent,
} from '../scroller/scroller.component';

export interface TreeTableNode<T = unknown> {
  node: TreeNode<T>;
  level: number;
  leaf: boolean;
  expanded: boolean;
  visible: boolean;
}

export type TreeTableSelectionMode = 'single' | 'multiple' | 'checkbox' | null;
export type TreeTableSortMode = 'single' | 'multiple';
export type TreeTableFilterMatchMode =
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'notEquals'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte';

export interface TreeTableSortMeta {
  field: string;
  order: number;
}

export interface TreeTableFilterMeta {
  value: unknown;
  matchMode: TreeTableFilterMatchMode;
}

export interface TreeTableLazyLoadEvent {
  first: number;
  rows: number;
  sortField?: string;
  sortOrder?: number;
  multiSortMeta?: TreeTableSortMeta[];
  filters?: Record<string, TreeTableFilterMeta>;
  globalFilter?: string;
}

export interface TreeTableNodeEvent {
  originalEvent?: Event;
  node: TreeNode;
}

let _uidCounter = 0;

function assignKey(node: TreeNode): string {
  if (!(node as Record<string, unknown>)['__uid']) {
    (node as Record<string, unknown>)['__uid'] = `tt_${_uidCounter++}`;
  }
  return (node as Record<string, unknown>)['__uid'] as string;
}

@Service({ autoProvided: false })
export class TreeTableService {
  private readonly _expanded = signal<ReadonlySet<string>>(new Set());
  readonly expanded = this._expanded.asReadonly();

  private readonly _lastToggle =
    signal<{ key: string; node: TreeNode; expanded: boolean } | null>(null);
  readonly lastToggle = this._lastToggle.asReadonly();

  toggle(key: string, node: TreeNode): void {
    this._expanded.update((s) => {
      const next = new Set(s);
      let expanded: boolean;
      if (next.has(key) || node.expanded === true) {
        next.delete(key);
        node.expanded = false;
        expanded = false;
      } else {
        next.add(key);
        node.expanded = true;
        expanded = true;
      }
      this._lastToggle.set({ key, node, expanded });
      return next;
    });
  }

  isExpanded(key: string): boolean {
    return this._expanded().has(key);
  }

  setExpanded(keys: ReadonlySet<string>): void {
    this._expanded.set(new Set(keys));
  }
}

@Component({
  selector: 'f-treetabletoggler',
  imports: [UiIconComponent],
  template: `
    @if (!rowNode().leaf) {
      <button
        type="button"
        class="inline-flex items-center justify-center w-6 h-6 rounded-md text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-hover-color) transition-colors duration-[var(--f-transition-duration)] cursor-pointer shrink-0 align-middle focus:outline-none focus-visible:ring-focus"
        (click)="onToggle($event)"
        [attr.aria-expanded]="rowNode().expanded"
      >
        <ui-icon
          name="chevron-right"
          class="text-xs transition-transform duration-150"
          [class.rotate-90]="rowNode().expanded"
        ></ui-icon>
      </button>
    } @else {
      <span class="inline-block w-6 h-6 shrink-0"></span>
    }
  `,
  host: {
    class: 'inline-flex items-center align-middle',
    '[style.padding-left.px]': 'rowNode().level * 16',
    '[attr.aria-level]': 'rowNode().level + 1',
  },
})
export class TreeTableTogglerComponent {
  readonly rowNode = input.required<TreeTableNode>();

  private readonly svc = inject(TreeTableService, { optional: true });

  onToggle(event: Event): void {
    event.stopPropagation();
    const rn = this.rowNode();
    const key = assignKey(rn.node);
    this.svc?.toggle(key, rn.node);
  }
}

@Component({
  selector: 'f-treetable',
  imports: [UiIconComponent, NgTemplateOutlet, PaginatorComponent, ScrollerComponent],
  providers: [TreeTableService],
  styles: [
    `
      :host ::ng-deep table thead tr th {
        padding: 0.8125rem 1rem;
        font-size: 0.875rem;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--f-text-muted-color);
        white-space: nowrap;
        background: transparent;
      }
      :host ::ng-deep table tbody tr td {
        padding: 0.8125rem 1rem;
        color: var(--f-text-color);
        font-size: 0.875rem;
        vertical-align: middle;
      }
      :host ::ng-deep table tbody tr:hover td {
        background-color: var(--f-content-hover-background);
      }
    `,
  ],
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
          <table role="treegrid" [attr.aria-busy]="true" class="w-full text-sm text-left border-collapse">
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
          <div class="flex flex-col items-center justify-center py-20 gap-3">
            <ui-icon
              name="loader-circle"
              [spin]="true"
              class="text-2xl text-primary/60"
            ></ui-icon>
            <span class="text-sm text-(--f-text-muted-color)">Loading...</span>
          </div>
        }
      } @else if (virtualScroll() && scrollable()) {
        <table role="treegrid" class="w-full text-sm text-left border-collapse" [style]="virtualTableStyle()">
          <thead class="bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">
            @if (headerTemplate()) {
              <ng-container [ngTemplateOutlet]="headerTemplate()" />
            }
          </thead>
        </table>
        @if (flatRows().length > 0) {
          <f-scroller
            [items]="flatRows()"
            [itemSize]="virtualScrollItemSize()"
            [scrollHeight]="scrollHeight()"
            [lazy]="lazy()"
            [loading]="false"
            (onLazyLoad)="onScrollerLazyLoad($event)"
          >
            <ng-template let-row let-i="index">
              <table role="treegrid" class="w-full text-sm text-left border-collapse" [style]="virtualTableStyle()">
                <tbody class="divide-y divide-(--f-content-border-color)">
                  @if (bodyTemplate()) {
                    <ng-container
                      [ngTemplateOutlet]="bodyTemplate()"
                      [ngTemplateOutletContext]="{
                        $implicit: row,
                        rowData: row.node.data,
                        rowNode: row,
                        rowIndex: i,
                      }"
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
          <table role="treegrid" class="w-full text-sm text-left border-collapse" [style]="normalTableStyle()">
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
              @if (flatRows().length > 0) {
                @for (row of flatRows(); track trackByRow($index, row); let i = $index) {
                  @if (row.visible) {
                    @if (bodyTemplate()) {
                      <ng-container
                        [ngTemplateOutlet]="bodyTemplate()"
                        [ngTemplateOutletContext]="{
                          $implicit: row,
                          rowData: row.node.data,
                          rowNode: row,
                          rowIndex: i,
                        }"
                      />
                    }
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
                        <p class="text-sm font-medium text-(--f-text-muted-color)">
                          No records found
                        </p>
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
  host: { '[class]': 'hostClass()' },
})
export class TreeTableComponent implements OnInit {
  readonly value = input<TreeNode[]>([]);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly dataKey = input<string>('id');
  readonly styleClass = input<string>('');
  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);
  readonly tableStyle = input<Record<string, string> | null>(null);
  readonly scrollable = input(false, { transform: booleanAttribute });
  readonly scrollHeight = input<string>('28rem');
  readonly resizableColumns = input(false, { transform: booleanAttribute });

  readonly lazy = input(false, { transform: booleanAttribute });
  readonly totalRecords = input<number>(0);
  readonly paginator = input(false, { transform: booleanAttribute });
  readonly first = input<number>(0);
  readonly rows = input<number>(10);
  readonly rowsPerPageOptions = input<number[]>([]);
  readonly showCurrentPageReport = input(false, {
    transform: booleanAttribute,
  });
  readonly currentPageReportTemplate = input<string>('');

  readonly globalFilterFields = input<string[]>([]);
  readonly filterDelay = input<number>(300);

  readonly selectionMode = input<TreeTableSelectionMode>(null);
  readonly sortMode = input<TreeTableSortMode>('single');

  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(46);

  readonly sortField = model<string | null>(null);
  readonly sortOrder = model<number>(1);
  readonly multiSortMeta = model<TreeTableSortMeta[]>([]);
  readonly filters = model<Record<string, TreeTableFilterMeta>>({});
  readonly selection = model<unknown>(null);
  readonly contextMenuSelection = model<TreeNode | null>(null);

  readonly onLazyLoad = output<TreeTableLazyLoadEvent>();
  readonly onSort = output<{ sortField: string | null; sortOrder: number; multiSortMeta?: TreeTableSortMeta[] }>();
  readonly onFilter = output<{ filters: Record<string, TreeTableFilterMeta> }>();
  readonly onNodeExpand = output<TreeTableNodeEvent>();
  readonly onNodeCollapse = output<TreeTableNodeEvent>();
  readonly onNodeSelect = output<TreeTableNodeEvent>();
  readonly onNodeUnselect = output<TreeTableNodeEvent>();
  readonly onRowContextMenu = output<{ originalEvent: MouseEvent; node: TreeNode }>();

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

  private readonly svc = inject(TreeTableService);

  private readonly _currentFirst = signal(0);
  private readonly _currentRows = signal(10);
  readonly currentFirst = this._currentFirst.asReadonly();
  readonly currentRows = this._currentRows.asReadonly();

  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();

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

  private readonly filterResult = computed(() => {
    if (this.lazy()) return { nodes: this.value(), matchedKeys: new Set<string>() };
    const query = this.filterText().trim().toLowerCase();
    const hasFilters = Object.keys(this.filters()).length > 0;
    if (!query && !hasFilters) return { nodes: this.value(), matchedKeys: new Set<string>() };
    return this.filterNodes(this.value(), query);
  });

  readonly filteredRoots = computed(() => this.filterResult().nodes);
  private readonly filterMatchedKeys = computed(() => this.filterResult().matchedKeys);

  readonly sortedRoots = computed(() => {
    const roots = this.filteredRoots();
    if (this.lazy()) return roots;
    return this.sortNodesRecursive(roots);
  });

  readonly effectiveTotalRecords = computed(() =>
    this.lazy() ? this.totalRecords() : this.filteredRoots().length,
  );

  readonly pagedRoots = computed(() => {
    const roots = this.sortedRoots();
    if (this.lazy() || !this.paginator()) return roots;
    const start = this.currentFirst();
    return roots.slice(start, start + this.currentRows());
  });

  readonly flatRows = computed<TreeTableNode[]>(() => {
    const expandedKeys = this.svc.expanded();
    const matched = this.filterMatchedKeys();
    const roots = this.virtualScroll() ? this.sortedRoots() : this.pagedRoots();
    const rows: TreeTableNode[] = [];
    this._flatten(roots, rows, 0, true, expandedKeys, matched.size > 0 ? matched : null);
    return rows;
  });

  constructor() {
    // Bridge internal expand/collapse toggles (fired by TreeTableTogglerComponent,
    // which is injected into the same DI subtree via TreeTableService) out to
    // this component's own onNodeExpand/onNodeCollapse outputs.
    effect(() => {
      const toggle = this.svc.lastToggle();
      if (!toggle) return;
      untracked(() => {
        if (toggle.expanded) this.onNodeExpand.emit({ node: toggle.node });
        else this.onNodeCollapse.emit({ node: toggle.node });
      });
    });
  }

  ngOnInit(): void {
    this._currentFirst.set(this.first());
    this._currentRows.set(this.rows());
    if (this.lazy()) {
      this.onLazyLoad.emit(this.buildLazyEvent(this.first(), this.rows()));
    }
  }

  trackByRow(_idx: number, row: TreeTableNode): unknown {
    return assignKey(row.node);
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

  filterGlobal(value: string): void {
    this._filterText.set(value);
    this._currentFirst.set(0);
    if (this.lazy()) {
      this.onLazyLoad.emit(this.buildLazyEvent(0, this.currentRows()));
    }
  }

  filter(
    value: unknown,
    field: string,
    matchMode: TreeTableFilterMatchMode = 'contains',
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

  clearFilter(field: string): void {
    const next = { ...this.filters() };
    delete next[field];
    this.filters.set(next);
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
        } else if (current.length === 1 && idx === 0 && current[0].order === -1) {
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
      this.onSort.emit({ sortField: this.sortField(), sortOrder: this.sortOrder() });
    }

    if (this.lazy()) {
      this.onLazyLoad.emit(this.buildLazyEvent(this.currentFirst(), this.currentRows()));
    }
  }

  isSelected(node: TreeNode): boolean {
    const sel = this.selection();
    if (sel == null) return false;
    if (Array.isArray(sel)) return sel.some((n) => this.nodesEqual(n as TreeNode, node));
    return this.nodesEqual(sel as TreeNode, node);
  }

  isPartialSelected(node: TreeNode): boolean {
    if (this.selectionMode() !== 'checkbox' || this.isSelected(node)) return false;
    if (!node.children?.length) return false;
    let any = false;
    let all = true;
    for (const child of node.children) {
      const childSelected = this.isSelected(child) || this.isPartialSelected(child);
      any = any || childSelected;
      all = all && this.isSelected(child);
    }
    return any && !all;
  }

  toggleNodeSelection(node: TreeNode, event?: Event): void {
    const mode = this.selectionMode();
    if (!mode) return;

    if (mode === 'single') {
      const already = this.isSelected(node);
      this.selection.set(already ? null : node);
      already
        ? this.onNodeUnselect.emit({ originalEvent: event, node })
        : this.onNodeSelect.emit({ originalEvent: event, node });
      return;
    }

    if (mode === 'multiple') {
      const current = Array.isArray(this.selection())
        ? [...(this.selection() as TreeNode[])]
        : [];
      const idx = current.findIndex((n) => this.nodesEqual(n, node));
      if (idx > -1) {
        current.splice(idx, 1);
        this.selection.set(current);
        this.onNodeUnselect.emit({ originalEvent: event, node });
      } else {
        current.push(node);
        this.selection.set(current);
        this.onNodeSelect.emit({ originalEvent: event, node });
      }
      return;
    }

    const map = new Map<string, TreeNode>();
    for (const n of Array.isArray(this.selection()) ? (this.selection() as TreeNode[]) : []) {
      map.set(assignKey(n), n);
    }
    const willSelect = !map.has(assignKey(node));
    this.setDescendants(node, willSelect, map);
    this.selection.set([...map.values()]);
    willSelect
      ? this.onNodeSelect.emit({ originalEvent: event, node })
      : this.onNodeUnselect.emit({ originalEvent: event, node });
  }

  onRowContextMenuHandler(event: MouseEvent, node: TreeNode): void {
    event.preventDefault();
    this.contextMenuSelection.set(node);
    this.onRowContextMenu.emit({ originalEvent: event, node });
  }

  toggleRow(node: TreeNode): void {
    this.svc.toggle(assignKey(node), node);
  }

  isRowExpanded(node: TreeNode): boolean {
    return this.svc.isExpanded(assignKey(node));
  }

  expandAll(): void {
    const keys = new Set<string>();
    const collect = (nodes: TreeNode[]) => {
      for (const node of nodes) {
        if (node.children?.length) {
          keys.add(assignKey(node));
          collect(node.children);
        }
      }
    };
    collect(this.value());
    this.svc.setExpanded(keys);
  }

  collapseAll(): void {
    this.svc.setExpanded(new Set());
  }

  private setDescendants(node: TreeNode, selected: boolean, map: Map<string, TreeNode>): void {
    const key = assignKey(node);
    if (selected) map.set(key, node);
    else map.delete(key);
    for (const child of node.children ?? []) this.setDescendants(child, selected, map);
  }

  private nodesEqual(a: TreeNode, b: TreeNode): boolean {
    return assignKey(a) === assignKey(b);
  }

  private fieldValue(node: TreeNode, field: string): unknown {
    return (
      (node.data as Record<string, unknown> | undefined)?.[field] ??
      (node as Record<string, unknown>)[field]
    );
  }

  private matchesQuery(node: TreeNode, query: string): boolean {
    if (!query) return true;
    const fields = this.globalFilterFields();
    if (!fields.length) return String(node.label ?? '').toLowerCase().includes(query);
    return fields.some((field) => {
      const val = this.fieldValue(node, field);
      return val != null && String(val).toLowerCase().includes(query);
    });
  }

  private matchesFilters(node: TreeNode): boolean {
    const entries = Object.entries(this.filters()).filter(
      ([, f]) => f.value !== null && f.value !== undefined && f.value !== '',
    );
    if (!entries.length) return true;
    return entries.every(([field, f]) =>
      this.matchValue(this.fieldValue(node, field), f.value, f.matchMode),
    );
  }

  private filterNodes(
    nodes: TreeNode[],
    query: string,
  ): { nodes: TreeNode[]; matchedKeys: Set<string> } {
    const matchedKeys = new Set<string>();
    const out: TreeNode[] = [];
    for (const node of nodes) {
      const key = assignKey(node);
      const selfMatch = this.matchesQuery(node, query) && this.matchesFilters(node);
      const childResult = node.children?.length
        ? this.filterNodes(node.children, query)
        : null;
      const childMatch = !!childResult && childResult.nodes.length > 0;

      if (selfMatch || childMatch) {
        matchedKeys.add(key);
        if (childResult) for (const k of childResult.matchedKeys) matchedKeys.add(k);
        out.push(childResult ? { ...node, children: childResult.nodes } : node);
      }
    }
    return { nodes: out, matchedKeys };
  }

  private sortNodesRecursive(nodes: TreeNode[]): TreeNode[] {
    // Skip cloning entirely when there's nothing to sort — spreading nodes
    // here (even with no active sort) mints new object identities, which
    // desyncs the __uid assigned by assignKey() from the original nodes
    // held externally (e.g. by expandAll()/toggleRow() callers), silently
    // breaking expand/collapse state.
    const hasActiveSort =
      this.sortMode() === 'multiple' ? this.multiSortMeta().length > 0 : !!this.sortField();
    if (!hasActiveSort) return nodes;

    const withSortedChildren = nodes.map((n) =>
      n.children?.length ? { ...n, children: this.sortNodesRecursive(n.children) } : n,
    );

    if (this.sortMode() === 'multiple') {
      const metas = this.multiSortMeta();
      if (!metas.length) return withSortedChildren;
      return withSortedChildren.sort((a, b) => {
        for (const meta of metas) {
          const result =
            this.compareValues(this.fieldValue(a, meta.field), this.fieldValue(b, meta.field)) *
            meta.order;
          if (result !== 0) return result;
        }
        return 0;
      });
    }

    const field = this.sortField();
    if (!field) return withSortedChildren;
    const order = this.sortOrder();
    return withSortedChildren.sort(
      (a, b) => this.compareValues(this.fieldValue(a, field), this.fieldValue(b, field)) * order,
    );
  }

  private buildLazyEvent(first: number, rows: number): TreeTableLazyLoadEvent {
    const field = this.sortField();
    const multi = this.multiSortMeta();
    const filters = this.filters();
    return {
      first,
      rows,
      ...(field ? { sortField: field, sortOrder: this.sortOrder() } : {}),
      ...(this.sortMode() === 'multiple' && multi.length ? { multiSortMeta: multi } : {}),
      ...(Object.keys(filters).length ? { filters } : {}),
      ...(this.filterText() ? { globalFilter: this.filterText() } : {}),
    };
  }

  private matchValue(
    value: unknown,
    filterValue: unknown,
    matchMode: TreeTableFilterMatchMode,
  ): boolean {
    if (filterValue == null || filterValue === '') return true;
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
        return String(a).toLowerCase().startsWith(String(filterValue).toLowerCase());
      case 'endsWith':
        return String(a).toLowerCase().endsWith(String(filterValue).toLowerCase());
      case 'notContains':
        return !String(a).toLowerCase().includes(String(filterValue).toLowerCase());
      case 'contains':
      default:
        return String(a).toLowerCase().includes(String(filterValue).toLowerCase());
    }
  }

  private compareValues(a: unknown, b: unknown): number {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }

  private _flatten(
    nodes: TreeNode[],
    out: TreeTableNode[],
    level: number,
    parentVisible: boolean,
    expandedKeys: ReadonlySet<string>,
    forceExpandKeys: ReadonlySet<string> | null,
  ): void {
    for (const node of nodes) {
      const key = assignKey(node);
      const isLeaf = !node.children || node.children.length === 0;
      const isExpanded =
        expandedKeys.has(key) ||
        node.expanded === true ||
        (!isLeaf && !!forceExpandKeys?.has(key));

      out.push({
        node,
        level,
        leaf: isLeaf,
        expanded: isExpanded,
        visible: parentVisible,
      });

      if (!isLeaf && isExpanded) {
        this._flatten(node.children!, out, level + 1, parentVisible, expandedKeys, forceExpandKeys);
      }
    }
  }
}
