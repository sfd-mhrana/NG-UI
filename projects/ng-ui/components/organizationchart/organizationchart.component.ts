import { booleanAttribute, Component, computed, contentChild, contentChildren, input, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TreeNode } from '../../interfaces/tree-node';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type OrgChartSelectionMode = 'single' | 'multiple' | null;

let _uidCounter = 0;

function assignKey(node: TreeNode): string {
  if (!node.key) node.key = `oc_${_uidCounter++}`;
  return node.key;
}

@Component({
  selector: 'f-organizationchart',
  imports: [NgTemplateOutlet, UiIconComponent],
  host: { class: 'block w-full overflow-x-auto' },
  styles: [`
    .f-orgchart-node { position: relative; }
    .f-orgchart-children {
      display: flex;
      justify-content: center;
      position: relative;
      padding-top: 1.5rem;
    }
    .f-orgchart-children::before {
      content: '';
      position: absolute;
      top: 0;
      left: 50%;
      width: 1px;
      height: 1.5rem;
      background: var(--f-content-border-color);
    }
    .f-orgchart-child { position: relative; padding: 0 1rem; }
    .f-orgchart-child::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: var(--f-content-border-color);
    }
    .f-orgchart-child:first-child::before { left: 50%; }
    .f-orgchart-child:last-child::before { right: 50%; }
    .f-orgchart-child::after {
      content: '';
      position: absolute;
      top: 0;
      left: 50%;
      width: 1px;
      height: 1rem;
      background: var(--f-content-border-color);
    }
  `],
  template: `
    <ng-template #nodeTpl let-node>
      <div class="flex flex-col items-center" role="treeitem" [attr.aria-expanded]="hasChildren(node) ? isExpanded(node) : null" [attr.aria-selected]="selectionMode() ? isSelected(node) : null">
        <div
          class="f-orgchart-node inline-block border rounded-lg shadow-sm text-sm font-medium text-(--f-text-color) px-4 py-2.5 transition-colors"
          [class]="nodeClass(node)"
          [style]="nodeStyle(node)"
          (click)="onNodeClick($event, node)"
        >
          @if (nodeTemplateFor(node); as tpl) {
            <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: node }" />
          } @else if (contentTpl()) {
            <ng-container [ngTemplateOutlet]="contentTpl()" [ngTemplateOutletContext]="{ $implicit: node }" />
          } @else {
            {{ node.label }}
          }

          @if (collapsible() && hasChildren(node)) {
            <button
              type="button"
              class="absolute -bottom-3 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border border-(--f-content-border-color) bg-(--f-content-background) flex items-center justify-center shadow-sm hover:bg-(--f-content-hover-background) cursor-pointer z-10"
              [attr.aria-label]="isExpanded(node) ? 'Collapse' : 'Expand'"
              (click)="toggleNode($event, node)"
            >
              @if (togglerIconTpl()) {
                <ng-container [ngTemplateOutlet]="togglerIconTpl()" [ngTemplateOutletContext]="{ $implicit: isExpanded(node) }" />
              } @else {
                <ui-icon name="chevron-down" class="text-[10px] transition-transform duration-150" [class.rotate-180]="isExpanded(node)"></ui-icon>
              }
            </button>
          }
        </div>

        @if (hasChildren(node) && (!collapsible() || isExpanded(node))) {
          <div class="f-orgchart-children">
            @for (child of node.children; track childKey(child)) {
              <div class="f-orgchart-child">
                <ng-container [ngTemplateOutlet]="nodeTpl" [ngTemplateOutletContext]="{ $implicit: child }" />
              </div>
            }
          </div>
        }
      </div>
    </ng-template>

    <div [class]="containerClass()" [style]="style()">
      @if (loading()) {
        <div class="flex flex-col items-center justify-center py-10 text-(--f-text-muted-color) gap-3">
          <ui-icon name="loader-circle" [spin]="true" class="text-2xl text-primary/60"></ui-icon>
          <span class="text-sm text-(--f-text-muted-color)">Loading data...</span>
        </div>
      } @else if (value()) {
        <ng-container [ngTemplateOutlet]="nodeTpl" [ngTemplateOutletContext]="{ $implicit: value() }" />
      } @else {
        <div class="px-3 py-6 text-center text-sm text-(--f-text-muted-color)">{{ emptyMessage() }}</div>
      }
    </div>
  `,
})
export class OrganizationChartComponent {
  readonly value = input<TreeNode | null>(null);
  readonly selectionMode = input<OrgChartSelectionMode>(null);
  readonly collapsible = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input<string>('No data');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly selectionChange = output<TreeNode | TreeNode[] | null>();
  readonly nodeSelect = output<TreeNode>();
  readonly nodeUnselect = output<TreeNode>();
  readonly nodeExpand = output<TreeNode>();
  readonly nodeCollapse = output<TreeNode>();

  readonly contentTpl = contentChild(TemplateRef);
  readonly togglerIconRef = contentChild<TemplateRef<unknown>>('togglericon');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly togglerIconTpl = computed<TemplateRef<unknown> | null>(() =>
    this.togglerIconRef() ?? this.fTemplates().find(t => t.fTemplate() === 'togglericon')?.templateRef ?? null,
  );

  private readonly _selectedKeys = signal<Set<string>>(new Set());
  private readonly _expandedOverrides = signal<Map<string, boolean>>(new Map());

  readonly containerClass = computed(() => `flex justify-center min-w-max p-4 ${this.styleClass()}`);

  childKey(node: TreeNode): string { return assignKey(node); }

  hasChildren(node: TreeNode): boolean { return !!node.children?.length; }

  nodeTemplateFor(node: TreeNode): TemplateRef<unknown> | null {
    if (!node.type) return null;
    return this.fTemplates().find(t => t.fTemplate() === node.type)?.templateRef ?? null;
  }

  isExpanded(node: TreeNode): boolean {
    const key = assignKey(node);
    const override = this._expandedOverrides().get(key);
    return override !== undefined ? override : node.expanded !== false;
  }

  toggleNode(e: Event, node: TreeNode): void {
    e.stopPropagation();
    if (this.disabled()) return;
    const key = assignKey(node);
    const next = !this.isExpanded(node);
    this._expandedOverrides.update(m => {
      const copy = new Map(m);
      copy.set(key, next);
      return copy;
    });
    next ? this.nodeExpand.emit(node) : this.nodeCollapse.emit(node);
  }

  isSelected(node: TreeNode): boolean {
    return this._selectedKeys().has(assignKey(node));
  }

  nodeClass(node: TreeNode): string {
    const parts = ['border-(--f-content-border-color)', 'bg-(--f-content-background)'];
    if (this.selectionMode() && node.selectable !== false && !this.disabled()) parts.push('cursor-pointer');
    if (this.isSelected(node)) parts.push('ring-2 ring-primary border-primary');
    if (this.disabled() || node.selectable === false) parts.push('opacity-70');
    if (node.styleClass) parts.push(node.styleClass);
    return parts.join(' ');
  }

  nodeStyle(node: TreeNode): Record<string, string> | null {
    return ((node as Record<string, unknown>)['style'] as Record<string, string>) ?? null;
  }

  onNodeClick(e: Event, node: TreeNode): void {
    const mode = this.selectionMode();
    if (!mode || this.disabled() || node.selectable === false) return;
    e.stopPropagation();
    const key = assignKey(node);
    const wasSelected = this._selectedKeys().has(key);
    if (mode === 'single') {
      this._selectedKeys.set(wasSelected ? new Set() : new Set([key]));
    } else {
      this._selectedKeys.update(s => {
        const next = new Set(s);
        wasSelected ? next.delete(key) : next.add(key);
        return next;
      });
    }
    wasSelected ? this.nodeUnselect.emit(node) : this.nodeSelect.emit(node);
    this.emitSelection();
  }

  private findByKey(node: TreeNode | null, key: string): TreeNode | null {
    if (!node) return null;
    if (assignKey(node) === key) return node;
    for (const child of node.children ?? []) {
      const found = this.findByKey(child, key);
      if (found) return found;
    }
    return null;
  }

  private emitSelection(): void {
    const root = this.value();
    const keys = this._selectedKeys();
    const nodes = [...keys].map(k => this.findByKey(root, k)).filter((n): n is TreeNode => !!n);
    const mode = this.selectionMode();
    this.selectionChange.emit(mode === 'single' ? (nodes[0] ?? null) : nodes);
  }
}
