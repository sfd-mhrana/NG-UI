import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TreeNode } from '../../interfaces/tree-node';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ScrollerComponent } from '../scroller/scroller.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import {
  overlayPlacementStyle,
  overlayPosition,
} from '../shared/overlay-position';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { OverflowTitleDirective } from '../shared/overflow-title.directive';

export type TreeSelectionMode = 'single' | 'multiple' | 'checkbox';
export type TreeSelectDisplay = 'comma' | 'chip';
export type TreeSelectAppendTo = 'self' | 'body';

interface FlatTreeSelectNode {
  node: TreeNode;
  key: string;
  level: number;
  leaf: boolean;
  visible: boolean;
}

let _uidCounter = 0;

function assignKey(node: TreeNode): string {
  if (!node.key) {
    node.key = `ts_${_uidCounter++}`;
  }
  return node.key;
}

@Component({
  selector: 'f-treeselect',
  imports: [OverflowTitleDirective, UiIconComponent, NgTemplateOutlet, ScrollerComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TreeSelectComponent),
      multi: true,
    },
  ],
  host: {
    '[class]': 'hostClass()',
    '[style]': 'style()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <div class="relative w-full">
      <div
        #trigger
        role="combobox"
        [attr.id]="inputId() || null"
        aria-haspopup="tree"
        [attr.aria-expanded]="open()"
        [attr.aria-disabled]="isDisabled() || null"
        [attr.tabindex]="isDisabled() ? -1 : 0"
        [class]="triggerClass()"
        (click)="toggleOpen()"
        (keydown)="onTriggerKeyDown($event)"
      >
        @if (valueTpl()) {
          <span fOverflowTitle class="flex-1 min-w-0 truncate text-left text-sm">
            <ng-container
              [ngTemplateOutlet]="valueTpl()"
              [ngTemplateOutletContext]="{
                $implicit: selectedNodes(),
                placeholder: placeholder(),
              }"
            />
          </span>
        } @else if (selectionMode() === 'single') {
          <span fOverflowTitle
            class="truncate text-sm"
            [class.text-(--f-form-field-placeholder-color)]="
              !selectedLabels().length
            "
          >
            @if (selectedLabels().length) {
              {{ selectedLabels()[0] }}
            } @else {
              {{ placeholder() }}
            }
          </span>
        } @else if (selectedLabels().length && display() === 'chip') {
          <div class="flex flex-wrap items-center gap-1 flex-1 min-w-0">
            @for (lbl of selectedLabels(); track $index) {
              <span
                class="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary rounded-md text-xs font-medium shrink-0"
              >
                {{ lbl }}
                <button
                  type="button"
                  aria-label="Remove"
                  class="inline-flex items-center justify-center hover:opacity-70 cursor-pointer"
                  (click)="removeByKey($event, findKeyByLabel(lbl))"
                >
                  <ui-icon name="times" class="text-[10px]"></ui-icon>
                </button>
              </span>
            }
          </div>
        } @else if (selectedLabels().length) {
          <span fOverflowTitle class="flex-1 min-w-0 truncate text-sm text-(--f-text-color)">{{
            selectedLabels().join(', ')
          }}</span>
        } @else {
          <span class="text-(--f-form-field-placeholder-color) text-sm">{{
            placeholder()
          }}</span>
        }
        <span class="ml-auto flex items-center gap-1 shrink-0">
          @if (showClear() && selectedKeys().size && !isDisabled()) {
            <ui-icon
              name="x"
              class="text-xs text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) shrink-0"
              (click)="clear($event)"
            ></ui-icon>
          }
          <ui-icon
            name="chevron-down"
            class="text-xs text-(--f-form-field-placeholder-color) shrink-0 transition-transform duration-[var(--f-transition-duration)]"
            [class.rotate-180]="open()"
          ></ui-icon>
        </span>
      </div>

      @if (open()) {
        <div #panel [class]="panelClass()" [style]="panelStyle()">
          @if (headerTpl()) {
            <ng-container
              [ngTemplateOutlet]="headerTpl()"
              [ngTemplateOutletContext]="{ $implicit: options() }"
            />
          }
          @if (filter()) {
            <div class="p-2 border-b border-(--f-content-border-color)">
              <div
                class="flex items-center gap-2 px-2 py-1.5 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)"
              >
                <ui-icon
                  name="search"
                  class="text-xs text-(--f-text-muted-color) shrink-0"
                ></ui-icon>
                <input
                  type="text"
                  class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
                  [placeholder]="filterPlaceholder()"
                  [value]="filterText()"
                  (input)="onFilterInput($any($event.target).value)"
                  (click)="$event.stopPropagation()"
                />
              </div>
            </div>
          }

          @if (visibleFlatNodes().length === 0) {
            <div class="py-6 flex flex-col items-center gap-2">
              @if (emptyTpl()) {
                <ng-container [ngTemplateOutlet]="emptyTpl()" />
              } @else {
                <ui-icon
                  name="inbox"
                  class="text-2xl text-(--f-text-muted-color)"
                ></ui-icon>
                <span class="text-sm text-(--f-text-muted-color)">{{
                  emptyMessage()
                }}</span>
              }
            </div>
          } @else if (virtualScroll()) {
            <f-scroller
              role="tree"
              [items]="visibleFlatNodes()"
              [itemSize]="virtualScrollItemSize()"
              scrollHeight="16rem"
            >
              <ng-template let-row>
                <ng-container
                  [ngTemplateOutlet]="rowTpl"
                  [ngTemplateOutletContext]="{ $implicit: row }"
                />
              </ng-template>
            </f-scroller>
          } @else {
            <div class="flex-1 min-h-0 max-h-64 overflow-auto py-1" role="tree">
              @for (row of visibleFlatNodes(); track row.key) {
                <ng-container
                  [ngTemplateOutlet]="rowTpl"
                  [ngTemplateOutletContext]="{ $implicit: row }"
                />
              }
            </div>
          }

          @if (footerTpl()) {
            <ng-container
              [ngTemplateOutlet]="footerTpl()"
              [ngTemplateOutletContext]="{ $implicit: options() }"
            />
          }
        </div>
      }
    </div>

    <ng-template #rowTpl let-row>
      <div
        class="w-full text-left px-2 py-1.5 text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
        [style.padding-left.px]="row.level * 16 + 8"
        [class]="
          isSelected(row.key) && selectionMode() !== 'checkbox'
            ? 'bg-(--f-highlight-background) text-(--f-highlight-color)'
            : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)'
        "
        role="treeitem"
        [attr.aria-level]="row.level + 1"
        [attr.aria-expanded]="row.leaf ? null : isExpanded(row.key)"
        [attr.aria-selected]="row.node.selectable === false ? null : isSelected(row.key)"
        (click)="onNodeClick($event, row)"
      >
        @if (!row.leaf) {
          <button
            type="button"
            class="inline-flex items-center justify-center w-5 h-5 rounded-md hover:bg-(--f-content-hover-background) shrink-0 cursor-pointer"
            (click)="toggleExpand($event, row.key)"
          >
            <ui-icon
              name="chevron-right"
              class="text-[10px] transition-transform duration-150"
              [class.rotate-90]="isExpanded(row.key)"
            ></ui-icon>
          </button>
        } @else {
          <span class="inline-block w-5 h-5 shrink-0"></span>
        }

        @if (selectionMode() === 'checkbox' && row.node.selectable !== false) {
          <div
            class="w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors"
            [class]="
              isSelected(row.key)
                ? 'bg-primary border-primary'
                : isPartial(row.key)
                  ? 'bg-primary/30 border-primary'
                  : 'border-(--f-form-field-border-color) bg-(--f-form-field-background)'
            "
          >
            @if (isSelected(row.key)) {
              <ui-icon
                name="check"
                class="text-[9px] text-primary-contrast"
              ></ui-icon>
            } @else if (isPartial(row.key)) {
              <ui-icon
                name="minus"
                class="text-[9px] text-primary-contrast"
              ></ui-icon>
            }
          </div>
        }

        @if (row.node.icon) {
          <ui-icon
            [name]="row.node.icon"
            class="text-xs text-(--f-text-muted-color) shrink-0"
          ></ui-icon>
        }
        <span fOverflowTitle class="flex-1 truncate" [class.font-medium]="row.node.selectable === false">{{ row.node.label }}</span>
      </div>
    </ng-template>
  `,
})
export class TreeSelectComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef);

  readonly options = input<TreeNode[]>([]);
  readonly placeholder = input<string>('Select');
  readonly inputId = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('label');
  readonly filterPlaceholder = input<string>('Search...');
  readonly selectionMode = input<TreeSelectionMode>('single');
  readonly display = input<TreeSelectDisplay>('comma');
  readonly propagateSelectionDown = input(true, {
    transform: booleanAttribute,
  });
  readonly propagateSelectionUp = input(true, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(36);
  readonly emptyMessage = input<string>('No options');
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly appendTo = input<TreeSelectAppendTo>('body');
  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  private readonly triggerRef = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly _placement = overlayPosition({
    active: () => this.open() && this.appendTo() === 'body',
    anchor: () => this.triggerRef()?.nativeElement,
    panel: () => this.panelRef()?.nativeElement,
    options: () => ({ matchAnchorWidth: true }),
  });

  readonly panelClass = computed(() => {
    const position =
      this.appendTo() === 'body' ? 'fixed' : 'absolute w-full mt-1';
    return `${position} z-50 flex flex-col bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-hidden`;
  });

  readonly panelStyle = computed<Record<string, string>>(() =>
    this.appendTo() === 'body' ? overlayPlacementStyle(this._placement()) : {},
  );

  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();
  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();
  private readonly _selectedKeys = signal<Set<string>>(new Set());
  readonly selectedKeys = this._selectedKeys.asReadonly();
  private readonly expandedKeys = signal<Set<string>>(new Set());

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};
  private _keyToNode = new Map<string, TreeNode>();
  private _keyToParent = new Map<string, TreeNode | null>();

  readonly valueRef = contentChild<TemplateRef<unknown>>('value');
  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly valueTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.valueRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'value')?.templateRef ??
      null,
  );
  readonly headerTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.headerRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'header')?.templateRef ??
      null,
  );
  readonly footerTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.footerRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'footer')?.templateRef ??
      null,
  );
  readonly emptyTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.emptyRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'empty')?.templateRef ??
      null,
  );

  readonly triggerClass = computed(() => {
    const base =
      'w-full flex items-center gap-2 f-field-compact text-sm border bg-(--f-form-field-background) focus:outline-none focus-visible:ring-focus transition-all duration-[var(--f-transition-duration)]';
    const showInvalid = this.invalid() && this.touched();
    const stateClass = this.open()
      ? showInvalid
        ? 'border-red-400'
        : 'border-primary'
      : showInvalid
        ? 'border-red-400'
        : 'border-(--f-form-field-border-color) hover:border-(--f-form-field-hover-border-color)';
    const disabledClass = this.isDisabled()
      ? 'opacity-60 cursor-not-allowed'
      : 'cursor-pointer';
    return `${base} ${stateClass} ${disabledClass}`;
  });

  readonly flatNodes = computed<FlatTreeSelectNode[]>(() => {
    const expanded = this.expandedKeys();
    const q = this.filterText().toLowerCase();
    const out: FlatTreeSelectNode[] = [];
    this._keyToNode.clear();
    this._keyToParent.clear();
    this._flatten(this.options(), out, 0, true, expanded, q, null);
    return out;
  });

  readonly visibleFlatNodes = computed(() =>
    this.flatNodes().filter((row) => row.visible),
  );

  readonly selectedNodes = computed(() => {
    const keys = this.selectedKeys();
    const nodes: TreeNode[] = [];
    for (const row of this.flatNodes()) {
      if (keys.has(row.key)) nodes.push(row.node);
    }
    return nodes;
  });

  readonly selectedLabels = computed(() =>
    this.selectedNodes().map((n) => n.label ?? ''),
  );

  private matchesFilter(node: TreeNode, query: string): boolean {
    if (!query) return true;
    const fields = this.filterBy()
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
    if (!fields.length) fields.push('label');
    return fields.some((field) =>
      String((node as Record<string, unknown>)[field] ?? '')
        .toLowerCase()
        .includes(query),
    );
  }

  private _flatten(
    nodes: TreeNode[],
    out: FlatTreeSelectNode[],
    level: number,
    parentVisible: boolean,
    expanded: Set<string>,
    query: string,
    parent: TreeNode | null,
  ): boolean {
    let anyMatch = false;
    for (const node of nodes) {
      const key = assignKey(node);
      this._keyToNode.set(key, node);
      this._keyToParent.set(key, parent);
      const isLeaf = !node.children || node.children.length === 0;
      const selfMatch = this.matchesFilter(node, query);

      const startIdx = out.length;
      out.push({ node, key, level, leaf: isLeaf, visible: parentVisible });

      let childMatch = false;
      if (!isLeaf) {
        childMatch = this._flatten(
          node.children!,
          out,
          level + 1,
          parentVisible && (expanded.has(key) || !!query),
          expanded,
          query,
          node,
        );
      }

      const matches = selfMatch || childMatch;
      out[startIdx].visible = parentVisible && matches;
      anyMatch = anyMatch || matches;
    }
    return anyMatch;
  }

  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this._el.nativeElement.contains(e.target)) {
      this._open.set(false);
      this._onTouched();
    }
  }

  onFilterInput(v: string): void {
    this._filterText.set(v);
  }

  toggleOpen(): void {
    if (this.isDisabled()) return;
    this._open.update((v) => !v);
    if (!this.open()) {
      this._onTouched();
      return;
    }
  }

  onTriggerKeyDown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.toggleOpen();
    } else if (e.key === 'Escape' && this.open()) {
      e.preventDefault();
      this._open.set(false);
      this._onTouched();
    }
  }

  toggleExpand(e: Event, key: string): void {
    e.stopPropagation();
    this.expandedKeys.update((s) => {
      const next = new Set(s);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  isExpanded(key: string): boolean {
    return this.expandedKeys().has(key);
  }

  isSelected(key: string): boolean {
    return this.selectedKeys().has(key);
  }

  isPartial(key: string): boolean {
    if (this.selectionMode() !== 'checkbox' || this.selectedKeys().has(key))
      return false;
    const node = this._keyToNode.get(key);
    if (!node?.children?.length) return false;
    let any = false;
    let all = true;
    for (const child of node.children) {
      const childKey = assignKey(child);
      const childSelected =
        this.selectedKeys().has(childKey) || this.isPartial(childKey);
      any = any || childSelected;
      all = all && this.selectedKeys().has(childKey);
    }
    return any && !all;
  }

  onNodeClick(e: Event, row: FlatTreeSelectNode): void {
    e.stopPropagation();
    if (row.node.selectable === false) {
      if (!row.leaf) this.toggleExpand(e, row.key);
      return;
    }
    if (this.selectionMode() === 'checkbox') {
      this.toggleCheckbox(row.key);
    } else if (this.selectionMode() === 'multiple') {
      this.toggleMultiple(row.key);
    } else {
      this._selectedKeys.set(new Set([row.key]));
      this.emitChange();
      this._open.set(false);
      this._onTouched();
    }
  }

  private toggleMultiple(key: string): void {
    this._selectedKeys.update((s) => {
      const next = new Set(s);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
    this.emitChange();
  }

  private toggleCheckbox(key: string): void {
    const node = this._keyToNode.get(key);
    if (!node) return;
    const next = new Set(this.selectedKeys());
    const willSelect = !next.has(key);
    if (this.propagateSelectionDown()) {
      this.setDescendantSelection(node, willSelect, next);
    } else {
      willSelect ? next.add(key) : next.delete(key);
    }
    if (this.propagateSelectionUp()) {
      this.propagateUp(node, next);
    }
    this._selectedKeys.set(next);
    this.emitChange();
  }

  private setDescendantSelection(
    node: TreeNode,
    selected: boolean,
    set: Set<string>,
  ): void {
    const key = assignKey(node);
    selected ? set.add(key) : set.delete(key);
    for (const child of node.children ?? []) {
      this.setDescendantSelection(child, selected, set);
    }
  }

  private propagateUp(node: TreeNode, set: Set<string>): void {
    let parent = this._keyToParent.get(assignKey(node)) ?? null;
    while (parent) {
      const parentKey = assignKey(parent);
      const children = parent.children ?? [];
      const allSelected =
        children.length > 0 && children.every((c) => set.has(assignKey(c)));
      allSelected ? set.add(parentKey) : set.delete(parentKey);
      parent = this._keyToParent.get(parentKey) ?? null;
    }
  }

  findKeyByLabel(label: string): string {
    for (const row of this.flatNodes()) {
      if (row.node.label === label) return row.key;
    }
    return '';
  }

  removeByKey(e: Event, key: string): void {
    e.stopPropagation();
    if (!key) return;
    if (this.selectionMode() === 'checkbox') {
      this.toggleCheckbox(key);
    } else {
      this.toggleMultiple(key);
    }
  }

  clear(e: Event): void {
    e.stopPropagation();
    this._selectedKeys.set(new Set());
    this.emitChange();
    this._onTouched();
  }

  private emitChange(): void {
    const keys = this.selectedKeys();
    if (this.selectionMode() === 'single') {
      const [first] = keys;
      this._onChange(first ?? null);
      return;
    }
    this._onChange(Array.from(keys));
  }

  writeValue(v: unknown): void {
    if (v === null || v === undefined) {
      this._selectedKeys.set(new Set());
    } else if (Array.isArray(v)) {
      this._selectedKeys.set(new Set(v as string[]));
    } else {
      this._selectedKeys.set(new Set([v as string]));
    }
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this._onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
