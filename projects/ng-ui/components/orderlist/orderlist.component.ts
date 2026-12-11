import { booleanAttribute, Component, computed, contentChild, contentChildren, input, model, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ButtonComponent } from '../button/button.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type OrderListDropPosition = 'before' | 'after';

@Component({
  selector: 'f-orderlist',
  imports: [UiIconComponent, NgTemplateOutlet, ButtonComponent],
  host: { class: 'block w-full' },
  template: `
    <div [class]="containerClass()">
      <div class="flex-1 border border-(--f-content-border-color) rounded-lg overflow-hidden">
        @if (headerTpl()) {
          <div class="px-3 py-2 bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="headerTpl()" />
          </div>
        } @else if (header()) {
          <div class="px-3 py-2 text-sm font-semibold bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">{{ header() }}</div>
        }

        @if (filter()) {
          <div class="flex items-center gap-2 px-2 py-1.5 m-2 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)">
            <ui-icon name="search" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
            <input type="text" class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
              [disabled]="disabled()" [placeholder]="filterPlaceholder()" [value]="filterText()" (input)="onFilterInput($event)" />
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
          </div>
        } @else {
          <ul [class]="listClass()">
            @for (item of filteredValue(); track $index; let i = $index) {
              <li
                role="option"
                [attr.aria-selected]="isSelected(item)"
                [attr.tabindex]="focusedIndex() === i ? 0 : -1"
                [attr.draggable]="dragdrop() && !disabled() ? true : null"
                class="px-3 py-2 text-sm cursor-pointer transition-colors outline-none focus-visible:ring-focus"
                [class]="itemClass(item, i)"
                (click)="onItemClick($event, item, i)"
                (keydown)="onKeyDown($event, item, i)"
                (dragstart)="onDragStart($event, item)"
                (dragover)="onDragOver($event, item)"
                (dragleave)="onDragLeave($event, item)"
                (drop)="onDrop($event, item)"
                (dragend)="clearDragState()"
              >
                @if (itemTpl()) {
                  <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item, index: i, selected: isSelected(item) }" />
                } @else {
                  {{ item }}
                }
              </li>
            }
            @empty {
              @if (emptyTpl()) {
                <ng-container [ngTemplateOutlet]="emptyTpl()" />
              } @else {
                <li class="px-3 py-6 text-center text-sm text-(--f-text-muted-color) list-none">{{ filterText() ? emptyFilterMessage() : emptyMessage() }}</li>
              }
            }
          </ul>
        }
      </div>

      <div class="flex flex-col gap-1.5 justify-center">
        <f-button icon="chevron-up" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !hasSelection()" (onClick)="moveUp()"></f-button>
        <f-button icon="chevron-down" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !hasSelection()" (onClick)="moveDown()"></f-button>
        <f-button icon="chevrons-up" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !hasSelection()" (onClick)="moveTop()"></f-button>
        <f-button icon="chevrons-down" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !hasSelection()" (onClick)="moveBottom()"></f-button>
      </div>
    </div>
  `,
})
export class OrderListComponent<T = unknown> {
  readonly value = model<T[]>([]);
  readonly header = input<string>('');
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('');
  readonly filterPlaceholder = input<string>('Search...');
  readonly multiple = input(true, { transform: booleanAttribute });
  readonly dragdrop = input(false, { transform: booleanAttribute });
  readonly stripedRows = input(false, { transform: booleanAttribute });
  readonly responsive = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input<string>('No records found');
  readonly emptyFilterMessage = input<string>('No results found');
  readonly styleClass = input<string>('');

  readonly itemTpl = contentChild(TemplateRef);
  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }

  readonly headerTpl = computed<TemplateRef<unknown> | null>(() => this.headerRef() ?? this.namedTemplate('header'));
  readonly emptyTpl = computed<TemplateRef<unknown> | null>(() => this.emptyRef() ?? this.namedTemplate('empty'));

  readonly selected = model<T | null>(null);
  readonly onReorder = output<T[]>();
  readonly onSelectionChange = output<T[]>();

  private readonly _selectedSet = signal<Set<T>>(new Set());
  readonly selectedItems = computed(() => [...this._selectedSet()]);
  readonly hasSelection = computed(() => this._selectedSet().size > 0);

  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();
  private readonly _focusedIndex = signal(0);
  readonly focusedIndex = this._focusedIndex.asReadonly();

  private readonly _dragItem = signal<T | null>(null);
  private readonly _dropTarget = signal<T | null>(null);
  private readonly _dropPosition = signal<OrderListDropPosition | null>(null);

  readonly containerClass = computed(() => {
    const base = this.responsive() ? 'flex flex-col md:flex-row gap-2' : 'flex gap-2';
    return `${base} ${this.styleClass()}`;
  });

  readonly listClass = computed(() => {
    const base = 'max-h-72 overflow-auto py-1';
    return this.stripedRows() ? `${base} [&>li:nth-child(even)]:bg-(--f-content-hover-background)` : base;
  });

  private matchesFilter(item: T, query: string): boolean {
    const fields = this.filterBy().split(',').map(f => f.trim()).filter(Boolean);
    if (!fields.length) return String(item ?? '').toLowerCase().includes(query);
    if (item === null || typeof item !== 'object') return String(item ?? '').toLowerCase().includes(query);
    const rec = item as Record<string, unknown>;
    return fields.some(f => String(rec[f] ?? '').toLowerCase().includes(query));
  }

  readonly filteredValue = computed(() => {
    const q = this.filterText().trim().toLowerCase();
    if (!q) return this.value();
    return this.value().filter(item => this.matchesFilter(item, q));
  });

  isSelected(item: T): boolean { return this._selectedSet().has(item); }

  itemClass(item: T, index: number): string {
    const parts: string[] = [];
    if (this.isSelected(item)) parts.push('bg-(--f-highlight-background) text-(--f-highlight-color)');
    else parts.push('text-(--f-text-color) hover:bg-(--f-content-hover-background)');
    if (this._dropTarget() === item) {
      parts.push(this._dropPosition() === 'before' ? 'border-t-2 border-primary' : 'border-b-2 border-primary');
    }
    void index;
    return parts.join(' ');
  }

  onFilterInput(e: Event): void { this._filterText.set((e.target as HTMLInputElement).value); }
  clearFilter(): void { this._filterText.set(''); }

  onItemClick(e: MouseEvent, item: T, index: number): void {
    if (this.disabled()) return;
    this._focusedIndex.set(index);
    this.selectItem(item);
    void e;
  }

  private selectItem(item: T): void {
    if (this.multiple()) {
      this._selectedSet.update(s => {
        const next = new Set(s);
        next.has(item) ? next.delete(item) : next.add(item);
        return next;
      });
    } else {
      this._selectedSet.set(new Set([item]));
    }
    this.selected.set(item);
    this.onSelectionChange.emit(this.selectedItems());
  }

  private selectedSorted(): T[] {
    const list = this.value();
    return this.selectedItems()
      .filter(i => list.includes(i))
      .sort((a, b) => list.indexOf(a) - list.indexOf(b));
  }

  private commit(list: T[]): void {
    this.value.set(list);
    this.onReorder.emit(list);
  }

  moveUp(): void {
    const list = [...this.value()];
    for (const item of this.selectedSorted()) {
      const i = list.indexOf(item);
      if (i > 0) [list[i], list[i - 1]] = [list[i - 1], list[i]];
    }
    this.commit(list);
  }

  moveDown(): void {
    const list = [...this.value()];
    for (const item of [...this.selectedSorted()].reverse()) {
      const i = list.indexOf(item);
      if (i >= 0 && i < list.length - 1) [list[i], list[i + 1]] = [list[i + 1], list[i]];
    }
    this.commit(list);
  }

  moveTop(): void {
    const list = [...this.value()];
    for (const item of [...this.selectedSorted()].reverse()) {
      const i = list.indexOf(item);
      if (i > 0) {
        list.splice(i, 1);
        list.unshift(item);
      }
    }
    this.commit(list);
  }

  moveBottom(): void {
    const list = [...this.value()];
    for (const item of this.selectedSorted()) {
      const i = list.indexOf(item);
      if (i >= 0 && i < list.length - 1) {
        list.splice(i, 1);
        list.push(item);
      }
    }
    this.commit(list);
  }

  onKeyDown(e: KeyboardEvent, item: T, index: number): void {
    if (this.disabled()) return;
    const len = this.filteredValue().length;
    if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.isSelected(item)) this.selectItem(item);
      this.moveUp();
      return;
    }
    if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      if (!this.isSelected(item)) this.selectItem(item);
      this.moveDown();
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._focusedIndex.set(Math.min(index + 1, len - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        this._focusedIndex.set(Math.max(index - 1, 0));
        break;
      case 'Home':
        e.preventDefault();
        this._focusedIndex.set(0);
        break;
      case 'End':
        e.preventDefault();
        this._focusedIndex.set(len - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.selectItem(item);
        break;
    }
  }

  onDragStart(e: DragEvent, item: T): void {
    if (!this.dragdrop() || this.disabled()) { e.preventDefault(); return; }
    e.dataTransfer?.setData('text/plain', '');
    this._dragItem.set(item);
  }

  onDragOver(e: DragEvent, item: T): void {
    const dragItem = this._dragItem();
    if (!this.dragdrop() || !dragItem || dragItem === item) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const position: OrderListDropPosition = e.clientY - rect.top < rect.height / 2 ? 'before' : 'after';
    this._dropTarget.set(item);
    this._dropPosition.set(position);
  }

  onDragLeave(_e: DragEvent, item: T): void {
    if (this._dropTarget() === item) {
      this._dropTarget.set(null);
      this._dropPosition.set(null);
    }
  }

  onDrop(e: DragEvent, item: T): void {
    e.preventDefault();
    const dragItem = this._dragItem();
    const position = this._dropPosition();
    if (dragItem && position && this._dropTarget() === item) {
      const list = [...this.value()];
      const from = list.indexOf(dragItem);
      if (from !== -1) {
        list.splice(from, 1);
        let to = list.indexOf(item);
        if (position === 'after') to += 1;
        list.splice(Math.max(to, 0), 0, dragItem);
        this.commit(list);
      }
    }
    this.clearDragState();
  }

  protected clearDragState(): void {
    this._dragItem.set(null);
    this._dropTarget.set(null);
    this._dropPosition.set(null);
  }
}
