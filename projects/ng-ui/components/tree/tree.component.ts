import { booleanAttribute, Component, computed, contentChild, contentChildren, input, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { TreeNode } from '../../interfaces/tree-node';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { ScrollerComponent } from '../scroller/scroller.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type TreeSelectionMode = 'single' | 'multiple' | 'checkbox' | null;
export type TreeDropPosition = 'before' | 'after' | 'inside';

export interface TreeNodeDropEvent {
  dragNode: TreeNode;
  dropNode: TreeNode;
  position: TreeDropPosition;
}

export interface TreeNodeContextMenuEvent {
  originalEvent: MouseEvent;
  node: TreeNode;
}

export interface TreeFilterEvent {
  originalEvent: Event;
  query: string;
  matchCount: number;
}

interface FlatNode {
  node: TreeNode;
  key: string;
  level: number;
  leaf: boolean;
  loading: boolean;
  disabled: boolean;
}

let _uidCounter = 0;

function assignKey(node: TreeNode): string {
  if (!node.key) node.key = `tr_${_uidCounter++}`;
  return node.key;
}

@Component({
  selector: 'f-tree',
  imports: [UiIconComponent, NgTemplateOutlet, ScrollerComponent],
  host: { class: 'block w-full' },
  template: `
    <div [class]="containerClass()" [style]="style()" [attr.aria-disabled]="disabled() ? 'true' : null">
      @if (headerTpl()) {
        <div class="mb-2">
          <ng-container [ngTemplateOutlet]="headerTpl()" />
        </div>
      }

      @if (filter()) {
        <div class="flex items-center gap-2 px-2 py-1.5 mb-2 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)">
          <ui-icon name="search" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
          <input type="text" class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
            [disabled]="disabled()" placeholder="Search..." [value]="filterText()" (input)="onFilterInput($event)" />
          @if (filterText()) {
            <button type="button" class="inline-flex items-center text-(--f-text-muted-color) hover:text-(--f-text-hover-color) cursor-pointer" (click)="clearFilter()">
              <ui-icon name="times" class="text-xs"></ui-icon>
            </button>
          }
        </div>
      }

      @if (loading()) {
        <div class="flex flex-col items-center justify-center py-10 text-(--f-text-muted-color) gap-3">
          <ui-icon name="loader-circle" [spin]="true" class="text-2xl text-primary/60"></ui-icon>
          <span class="text-sm text-(--f-text-muted-color)">Loading data...</span>
        </div>
      } @else if (!flatNodes().length) {
        @if (emptyTpl()) {
          <ng-container [ngTemplateOutlet]="emptyTpl()" />
        } @else {
          <div class="px-3 py-6 text-center text-sm text-(--f-text-muted-color)">{{ emptyMessage() }}</div>
        }
      } @else if (virtualScroll()) {
        <f-scroller [items]="flatNodes()" [itemSize]="virtualScrollItemSize()" scrollHeight="20rem">
          <ng-template let-row>
            <ng-container [ngTemplateOutlet]="rowTpl" [ngTemplateOutletContext]="{ $implicit: row }" />
          </ng-template>
        </f-scroller>
      } @else {
        <ul role="tree" class="[&>li]:list-none">
          @for (row of flatNodes(); track row.key) {
            <ng-container [ngTemplateOutlet]="rowTpl" [ngTemplateOutletContext]="{ $implicit: row }" />
          }
        </ul>
      }

      @if (footerTpl()) {
        <div class="mt-2">
          <ng-container [ngTemplateOutlet]="footerTpl()" />
        </div>
      }
    </div>

    <ng-template #rowTpl let-row>
      <li
        role="treeitem"
        [attr.aria-expanded]="row.leaf ? null : isExpanded(row.key)"
        [attr.aria-selected]="selectionMode() ? isSelected(row.key) : null"
        [attr.aria-level]="row.level + 1"
        [attr.aria-disabled]="row.disabled ? 'true' : null"
        [attr.tabindex]="effectiveFocusedKey() === row.key ? 0 : -1"
        [attr.draggable]="dragEnabled(row) ? true : null"
        class="flex items-center gap-1.5 px-2 py-1.5 text-sm rounded-md cursor-pointer transition-colors outline-none focus-visible:ring-focus"
        [style.padding-left.px]="row.level * 16 + 8"
        [class]="rowClass(row)"
        (click)="onNodeClick(row)"
        (contextmenu)="onNodeContextMenu($event, row)"
        (keydown)="onRowKeyDown($event, row)"
        (dragstart)="onDragStart($event, row)"
        (dragover)="onDragOver($event, row)"
        (dragleave)="onDragLeave($event, row)"
        (drop)="onDrop($event, row)"
        (dragend)="clearDragState()"
      >
        @if (!row.leaf) {
          <button type="button" class="inline-flex items-center justify-center w-5 h-5 rounded-md hover:bg-(--f-content-hover-background) shrink-0 cursor-pointer" (click)="toggleExpand($event, row.key)">
            @if (row.loading) {
              <ui-icon name="loader-circle" [spin]="true" class="text-[10px]"></ui-icon>
            } @else {
              <ui-icon name="chevron-right" class="text-[10px] transition-transform duration-150" [class.rotate-90]="isExpanded(row.key)"></ui-icon>
            }
          </button>
        } @else {
          <span class="inline-block w-5 h-5 shrink-0"></span>
        }

        @if (selectionMode() === 'checkbox') {
          <div class="w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors"
            [class]="isSelected(row.key) ? 'bg-primary border-primary' : (isPartial(row.key) ? 'bg-primary/30 border-primary' : 'border-(--f-form-field-border-color) bg-(--f-form-field-background)')">
            @if (isSelected(row.key)) {
              <ui-icon name="check" class="text-[9px] text-primary-contrast"></ui-icon>
            } @else if (isPartial(row.key)) {
              <ui-icon name="minus" class="text-[9px] text-primary-contrast"></ui-icon>
            }
          </div>
        }

        @if (nodeTemplateFor(row.node); as tpl) {
          <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: row.node }" />
        } @else {
          @if (nodeIcon(row)) { <ui-icon [name]="nodeIcon(row)" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon> }
          <span class="flex-1 truncate">{{ row.node.label }}</span>
        }
      </li>
    </ng-template>
  `,
})
export class TreeComponent {
  readonly value = input<TreeNode[]>([]);
  readonly selectionMode = input<TreeSelectionMode>(null);
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('label');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input<string>('No records found');
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly propagateSelectionUp = input(true, { transform: booleanAttribute });
  readonly propagateSelectionDown = input(true, { transform: booleanAttribute });
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(32);
  readonly dragdropScope = input<string>('');

  readonly selectionChange = output<TreeNode[]>();
  readonly nodeSelect = output<TreeNode>();
  readonly nodeUnselect = output<TreeNode>();
  readonly nodeExpand = output<TreeNode>();
  readonly nodeCollapse = output<TreeNode>();
  readonly nodeContextMenu = output<TreeNodeContextMenuEvent>();
  readonly nodeDrop = output<TreeNodeDropEvent>();
  readonly onFilter = output<TreeFilterEvent>();

  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();
  private readonly _selectedKeys = signal<Set<string>>(new Set());
  readonly selectedKeys = this._selectedKeys.asReadonly();
  private readonly expandedKeys = signal<Set<string>>(new Set());
  private readonly _structureVersion = signal(0);
  private readonly _focusedKey = signal<string | null>(null);
  readonly focusedKey = this._focusedKey.asReadonly();

  private readonly _dragKey = signal<string | null>(null);
  private readonly _dropTargetKey = signal<string | null>(null);
  private readonly _dropPosition = signal<TreeDropPosition | null>(null);

  private _keyToNode = new Map<string, TreeNode>();
  private _keyToParentKey = new Map<string, string | null>();
  private _keyToContainer = new Map<string, TreeNode[]>();
  private _typeaheadBuffer = '';
  private _typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }

  readonly headerTpl = computed<TemplateRef<unknown> | null>(() => this.headerRef() ?? this.namedTemplate('header'));
  readonly footerTpl = computed<TemplateRef<unknown> | null>(() => this.footerRef() ?? this.namedTemplate('footer'));
  readonly emptyTpl = computed<TemplateRef<unknown> | null>(() => this.emptyRef() ?? this.namedTemplate('empty'));

  readonly containerClass = computed(() => {
    const base = 'w-full bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg p-2';
    const disabledClass = this.disabled() ? 'opacity-60 pointer-events-none' : '';
    return `${base} ${disabledClass} ${this.styleClass()}`;
  });

  readonly flatNodes = computed<FlatNode[]>(() => {
    this._structureVersion();
    const expanded = this.expandedKeys();
    const q = this.filterText().trim().toLowerCase();
    const out: FlatNode[] = [];
    this._keyToNode.clear();
    this._keyToParentKey.clear();
    this._keyToContainer.clear();
    this._flatten(this.value(), out, 0, expanded, q, null, this.value());
    return out;
  });

  readonly effectiveFocusedKey = computed(() => this.focusedKey() ?? this.flatNodes()[0]?.key ?? null);

  nodeTemplateFor(node: TreeNode): TemplateRef<unknown> | null {
    if (node.type) {
      const specific = this.fTemplates().find(t => t.fTemplate() === node.type)?.templateRef;
      if (specific) return specific;
    }
    return this.namedTemplate('node');
  }

  nodeIcon(row: FlatNode): string {
    const n = row.node;
    if (n.icon) return n.icon;
    if (!row.leaf) return (this.isExpanded(row.key) ? n.expandedIcon : n.collapsedIcon) ?? '';
    return '';
  }

  rowClass(row: FlatNode): string {
    const parts: string[] = [];
    if (row.disabled) {
      parts.push('opacity-50 cursor-not-allowed');
    } else if (this.isSelected(row.key) && this.selectionMode() !== 'checkbox') {
      parts.push('bg-(--f-highlight-background) text-(--f-highlight-color)');
    } else {
      parts.push('text-(--f-text-color) hover:bg-(--f-content-hover-background)');
    }
    if (row.node.styleClass) parts.push(row.node.styleClass);
    const dropClass = this.rowDropClass(row);
    if (dropClass) parts.push(dropClass);
    return parts.join(' ');
  }

  rowDropClass(row: FlatNode): string {
    if (this._dropTargetKey() !== row.key) return '';
    switch (this._dropPosition()) {
      case 'before': return 'border-t-2 border-primary';
      case 'after': return 'border-b-2 border-primary';
      case 'inside': return 'bg-primary/10 ring-1 ring-inset ring-primary/40';
      default: return '';
    }
  }

  private matchesFilter(node: TreeNode, query: string): boolean {
    if (!query) return true;
    const fields = this.filterBy().split(',').map(f => f.trim()).filter(Boolean);
    if (!fields.length) fields.push('label');
    return fields.some(field => String((node as Record<string, unknown>)[field] ?? '').toLowerCase().includes(query));
  }

  private _flatten(
    nodes: TreeNode[],
    out: FlatNode[],
    level: number,
    expanded: Set<string>,
    query: string,
    parentKey: string | null,
    container: TreeNode[],
  ): boolean {
    let anyMatch = false;
    for (const node of nodes) {
      const key = assignKey(node);
      this._keyToNode.set(key, node);
      this._keyToParentKey.set(key, parentKey);
      this._keyToContainer.set(key, container);
      const isLazyParent = node.leaf === false;
      const isLeaf = !isLazyParent && (!node.children || node.children.length === 0);
      const selfMatch = !query || this.matchesFilter(node, query);

      let childRows: FlatNode[] = [];
      let childMatch = false;
      if (!isLeaf && node.children?.length) {
        childRows = [];
        childMatch = this._flatten(node.children, childRows, level + 1, expanded, query, key, node.children);
      }

      if (selfMatch || childMatch) {
        out.push({
          node,
          key,
          level,
          leaf: isLeaf,
          loading: node['loading'] === true,
          disabled: node.selectable === false,
        });
        if (!isLeaf && (expanded.has(key) || query)) out.push(...childRows);
        anyMatch = true;
      }
    }
    return anyMatch;
  }

  onFilterInput(e: Event): void {
    const value = (e.target as HTMLInputElement).value;
    this._filterText.set(value);
    this.onFilter.emit({ originalEvent: e, query: value, matchCount: this.flatNodes().length });
  }

  clearFilter(): void {
    this._filterText.set('');
  }

  isExpanded(key: string): boolean { return this.expandedKeys().has(key); }
  isSelected(key: string): boolean { return this.selectedKeys().has(key); }

  isPartial(key: string): boolean {
    if (this.selectionMode() !== 'checkbox' || this.selectedKeys().has(key)) return false;
    const node = this._keyToNode.get(key);
    if (!node?.children?.length) return false;
    let any = false;
    let all = true;
    for (const child of node.children) {
      const childKey = assignKey(child);
      const childSelected = this.selectedKeys().has(childKey) || this.isPartial(childKey);
      any = any || childSelected;
      all = all && this.selectedKeys().has(childKey);
    }
    return any && !all;
  }

  toggleExpand(e: Event, key: string): void {
    e.stopPropagation();
    this.setExpanded(key, !this.isExpanded(key));
  }

  private setExpanded(key: string, expand: boolean): void {
    const node = this._keyToNode.get(key);
    if (!node) return;
    this.expandedKeys.update(s => {
      const next = new Set(s);
      if (expand) next.add(key); else next.delete(key);
      return next;
    });
    if (expand) {
      if (this.lazy() && !node.children) node['loading'] = true;
      this.nodeExpand.emit(node);
    } else {
      this.nodeCollapse.emit(node);
    }
  }

  setNodeChildren(key: string, children: TreeNode[]): void {
    const node = this._keyToNode.get(key);
    if (!node) return;
    node.children = children;
    node['loading'] = false;
    this._structureVersion.update(v => v + 1);
  }

  refresh(): void {
    this._structureVersion.update(v => v + 1);
  }

  onNodeClick(row: FlatNode): void {
    if (this.disabled() || row.disabled) return;
    this._focusedKey.set(row.key);
    const mode = this.selectionMode();
    if (!mode) return;
    if (mode === 'single') {
      const wasSelected = this.selectedKeys().has(row.key);
      this._selectedKeys.set(wasSelected ? new Set() : new Set([row.key]));
      wasSelected ? this.nodeUnselect.emit(row.node) : this.nodeSelect.emit(row.node);
    } else if (mode === 'multiple') {
      const wasSelected = this.selectedKeys().has(row.key);
      this._selectedKeys.update(s => {
        const next = new Set(s);
        wasSelected ? next.delete(row.key) : next.add(row.key);
        return next;
      });
      wasSelected ? this.nodeUnselect.emit(row.node) : this.nodeSelect.emit(row.node);
    } else if (mode === 'checkbox') {
      const next = new Set(this.selectedKeys());
      const willSelect = !next.has(row.key);
      if (this.propagateSelectionDown()) this.setDescendants(row.node, willSelect, next);
      else willSelect ? next.add(row.key) : next.delete(row.key);
      if (this.propagateSelectionUp()) this.propagateUp(row.key, next);
      this._selectedKeys.set(next);
      willSelect ? this.nodeSelect.emit(row.node) : this.nodeUnselect.emit(row.node);
    }
    this.emitSelection();
  }

  private setDescendants(node: TreeNode, selected: boolean, set: Set<string>): void {
    const key = assignKey(node);
    selected ? set.add(key) : set.delete(key);
    for (const child of node.children ?? []) this.setDescendants(child, selected, set);
  }

  private propagateUp(key: string, set: Set<string>): void {
    let parentKey = this._keyToParentKey.get(key) ?? null;
    while (parentKey) {
      const parent = this._keyToNode.get(parentKey);
      const children = parent?.children ?? [];
      const allSelected = children.length > 0 && children.every(c => set.has(assignKey(c)));
      allSelected ? set.add(parentKey) : set.delete(parentKey);
      parentKey = this._keyToParentKey.get(parentKey) ?? null;
    }
  }

  private emitSelection(): void {
    const keys = this.selectedKeys();
    const nodes = [...this._keyToNode.entries()].filter(([k]) => keys.has(k)).map(([, n]) => n);
    this.selectionChange.emit(nodes);
  }

  onNodeContextMenu(e: MouseEvent, row: FlatNode): void {
    if (this.disabled()) return;
    this.nodeContextMenu.emit({ originalEvent: e, node: row.node });
  }

  dragEnabled(row: FlatNode): boolean {
    return !this.disabled() && !!this.dragdropScope() && row.node.draggable !== false;
  }

  private dropAllowedInside(row: FlatNode): boolean {
    return !!this.dragdropScope() && row.node.droppable !== false;
  }

  onDragStart(e: DragEvent, row: FlatNode): void {
    if (!this.dragEnabled(row)) { e.preventDefault(); return; }
    e.dataTransfer?.setData('text/plain', row.key);
    this._dragKey.set(row.key);
  }

  onDragOver(e: DragEvent, row: FlatNode): void {
    const dragKey = this._dragKey();
    if (!this.dragdropScope() || !dragKey || dragKey === row.key) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const y = e.clientY - rect.top;
    let position: TreeDropPosition;
    if (y < rect.height * 0.25) position = 'before';
    else if (y > rect.height * 0.75) position = 'after';
    else position = this.dropAllowedInside(row) ? 'inside' : (y < rect.height / 2 ? 'before' : 'after');
    this._dropTargetKey.set(row.key);
    this._dropPosition.set(position);
  }

  onDragLeave(_e: DragEvent, row: FlatNode): void {
    if (this._dropTargetKey() === row.key) {
      this._dropTargetKey.set(null);
      this._dropPosition.set(null);
    }
  }

  onDrop(e: DragEvent, row: FlatNode): void {
    e.preventDefault();
    e.stopPropagation();
    const dragKey = this._dragKey();
    const position = this._dropPosition();
    if (dragKey && position && this._dropTargetKey() === row.key) {
      this.performDrop(dragKey, row.key, position);
    }
    this.clearDragState();
  }

  protected clearDragState(): void {
    this._dragKey.set(null);
    this._dropTargetKey.set(null);
    this._dropPosition.set(null);
  }

  private isDescendant(ancestor: TreeNode, node: TreeNode): boolean {
    for (const child of ancestor.children ?? []) {
      if (child === node || this.isDescendant(child, node)) return true;
    }
    return false;
  }

  private performDrop(dragKey: string, dropKey: string, position: TreeDropPosition): void {
    if (dragKey === dropKey) return;
    const dragNode = this._keyToNode.get(dragKey);
    const dropNode = this._keyToNode.get(dropKey);
    const sourceContainer = this._keyToContainer.get(dragKey);
    if (!dragNode || !dropNode || !sourceContainer) return;
    if (this.isDescendant(dragNode, dropNode)) return;

    const srcIdx = sourceContainer.indexOf(dragNode);
    if (srcIdx === -1) return;
    sourceContainer.splice(srcIdx, 1);

    if (position === 'inside') {
      dropNode.children = dropNode.children ?? [];
      dropNode.children.push(dragNode);
      this.setExpanded(dropKey, true);
    } else {
      const targetContainer = this._keyToContainer.get(dropKey) ?? [];
      const idx = targetContainer.indexOf(dropNode);
      const insertAt = position === 'before' ? idx : idx + 1;
      targetContainer.splice(Math.max(insertAt, 0), 0, dragNode);
    }

    this._structureVersion.update(v => v + 1);
    this.nodeDrop.emit({ dragNode, dropNode, position });
  }

  onRowKeyDown(e: KeyboardEvent, row: FlatNode): void {
    if (this.disabled()) return;
    const rows = this.flatNodes();
    const idx = rows.findIndex(r => r.key === row.key);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.focusByIndex(rows, idx + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.focusByIndex(rows, idx - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (!row.leaf && !this.isExpanded(row.key)) this.setExpanded(row.key, true);
        else if (!row.leaf) this.focusByIndex(rows, idx + 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (!row.leaf && this.isExpanded(row.key)) this.setExpanded(row.key, false);
        else {
          const parentKey = this._keyToParentKey.get(row.key);
          if (parentKey) this._focusedKey.set(parentKey);
        }
        break;
      case 'Home':
        e.preventDefault();
        this.focusByIndex(rows, 0);
        break;
      case 'End':
        e.preventDefault();
        this.focusByIndex(rows, rows.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.onNodeClick(row);
        break;
      default:
        if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) this.handleTypeahead(e.key, rows);
        break;
    }
  }

  private focusByIndex(rows: FlatNode[], idx: number): void {
    if (idx < 0 || idx >= rows.length) return;
    this._focusedKey.set(rows[idx].key);
  }

  private handleTypeahead(char: string, rows: FlatNode[]): void {
    this._typeaheadBuffer += char.toLowerCase();
    if (this._typeaheadTimer) clearTimeout(this._typeaheadTimer);
    this._typeaheadTimer = setTimeout(() => { this._typeaheadBuffer = ''; }, 500);
    const startIdx = rows.findIndex(r => r.key === this.effectiveFocusedKey());
    const ordered = [...rows.slice(startIdx + 1), ...rows.slice(0, startIdx + 1)];
    const match = ordered.find(r => String(r.node.label ?? '').toLowerCase().startsWith(this._typeaheadBuffer));
    if (match) this._focusedKey.set(match.key);
  }
}
