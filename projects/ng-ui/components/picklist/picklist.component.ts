import { booleanAttribute, Component, computed, contentChild, contentChildren, input, model, output, signal, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ButtonComponent } from '../button/button.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

type PickListZone = 'source' | 'target';
type PickListDropPosition = 'before' | 'after';

@Component({
  selector: 'f-picklist',
  imports: [UiIconComponent, NgTemplateOutlet, ButtonComponent],
  host: { class: 'block w-full' },
  template: `
    <div [class]="containerClass()">
      <div class="flex-1 border border-(--f-content-border-color) rounded-lg overflow-hidden">
        @if (sourceHeaderTpl()) {
          <div class="px-3 py-2 bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="sourceHeaderTpl()" />
          </div>
        } @else if (sourceHeader()) {
          <div class="px-3 py-2 text-sm font-semibold bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">{{ sourceHeader() }}</div>
        }
        @if (filter()) {
          <div class="flex items-center gap-2 px-2 py-1.5 m-2 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)">
            <ui-icon name="search" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
            <input type="text" class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
              [disabled]="disabled()" [placeholder]="sourceFilterPlaceholder()" [value]="sourceFilterText()" (input)="onSourceFilterInput($event)" />
          </div>
        }
        <ul [class]="listClass()" (dragover)="onZoneDragOver($event, 'source')" (drop)="onZoneDrop($event, 'source')">
          @for (item of filteredSource(); track $index; let i = $index) {
            <li
              role="option"
              [attr.aria-selected]="sourceSelected().has(item)"
              [attr.tabindex]="sourceFocusedIndex() === i ? 0 : -1"
              [attr.draggable]="dragdrop() && !disabled() ? true : null"
              class="px-3 py-2 text-sm cursor-pointer transition-colors outline-none focus-visible:ring-focus"
              [class]="itemClass('source', item)"
              (click)="onItemClick('source', item, i)"
              (keydown)="onKeyDown($event, 'source', item, i)"
              (dragstart)="onDragStart($event, item, 'source')"
              (dragover)="onDragOver($event, item, 'source')"
              (dragleave)="onDragLeave($event, item)"
              (drop)="onDrop($event, item, 'source')"
              (dragend)="clearDragState()"
            >
              @if (itemTpl()) {
                <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item, index: i, selected: sourceSelected().has(item) }" />
              } @else {
                {{ item }}
              }
            </li>
          }
          @empty {
            <li class="px-3 py-6 text-center text-sm text-(--f-text-muted-color) list-none">{{ sourceFilterText() ? emptyFilterMessage() : sourceEmptyMessage() }}</li>
          }
        </ul>
      </div>

      <div class="flex md:flex-col gap-1.5">
        <f-button icon="chevron-right" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !sourceSelected().size" (onClick)="moveToTarget()"></f-button>
        <f-button icon="chevrons-right" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !source().length" (onClick)="moveAllToTarget()"></f-button>
        <f-button icon="chevron-left" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !targetSelected().size" (onClick)="moveToSource()"></f-button>
        <f-button icon="chevrons-left" severity="secondary" variant="outlined" styleClass="w-8 h-8" [disabled]="disabled() || !target().length" (onClick)="moveAllToSource()"></f-button>
      </div>

      <div class="flex-1 border border-(--f-content-border-color) rounded-lg overflow-hidden">
        @if (targetHeaderTpl()) {
          <div class="px-3 py-2 bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">
            <ng-container [ngTemplateOutlet]="targetHeaderTpl()" />
          </div>
        } @else if (targetHeader()) {
          <div class="px-3 py-2 text-sm font-semibold bg-(--f-content-hover-background) border-b border-(--f-content-border-color)">{{ targetHeader() }}</div>
        }
        @if (filter()) {
          <div class="flex items-center gap-2 px-2 py-1.5 m-2 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)">
            <ui-icon name="search" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
            <input type="text" class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
              [disabled]="disabled()" [placeholder]="targetFilterPlaceholder()" [value]="targetFilterText()" (input)="onTargetFilterInput($event)" />
          </div>
        }
        <ul [class]="listClass()" (dragover)="onZoneDragOver($event, 'target')" (drop)="onZoneDrop($event, 'target')">
          @for (item of filteredTarget(); track $index; let i = $index) {
            <li
              role="option"
              [attr.aria-selected]="targetSelected().has(item)"
              [attr.tabindex]="targetFocusedIndex() === i ? 0 : -1"
              [attr.draggable]="dragdrop() && !disabled() ? true : null"
              class="px-3 py-2 text-sm cursor-pointer transition-colors outline-none focus-visible:ring-focus"
              [class]="itemClass('target', item)"
              (click)="onItemClick('target', item, i)"
              (keydown)="onKeyDown($event, 'target', item, i)"
              (dragstart)="onDragStart($event, item, 'target')"
              (dragover)="onDragOver($event, item, 'target')"
              (dragleave)="onDragLeave($event, item)"
              (drop)="onDrop($event, item, 'target')"
              (dragend)="clearDragState()"
            >
              @if (itemTpl()) {
                <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item, index: i, selected: targetSelected().has(item) }" />
              } @else {
                {{ item }}
              }
            </li>
          }
          @empty {
            <li class="px-3 py-6 text-center text-sm text-(--f-text-muted-color) list-none">{{ targetFilterText() ? emptyFilterMessage() : targetEmptyMessage() }}</li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class PickListComponent<T = unknown> {
  readonly source = model<T[]>([]);
  readonly target = model<T[]>([]);
  readonly sourceHeader = input<string>('');
  readonly targetHeader = input<string>('');
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('');
  readonly sourceFilterPlaceholder = input<string>('Search...');
  readonly targetFilterPlaceholder = input<string>('Search...');
  readonly dragdrop = input(false, { transform: booleanAttribute });
  readonly stripedRows = input(false, { transform: booleanAttribute });
  readonly responsive = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly sourceEmptyMessage = input<string>('No records found');
  readonly targetEmptyMessage = input<string>('No records found');
  readonly emptyFilterMessage = input<string>('No results found');
  readonly styleClass = input<string>('');

  readonly itemTpl = contentChild(TemplateRef);
  readonly sourceHeaderRef = contentChild<TemplateRef<unknown>>('sourceHeader');
  readonly targetHeaderRef = contentChild<TemplateRef<unknown>>('targetHeader');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }

  readonly sourceHeaderTpl = computed<TemplateRef<unknown> | null>(() => this.sourceHeaderRef() ?? this.namedTemplate('sourceheader'));
  readonly targetHeaderTpl = computed<TemplateRef<unknown> | null>(() => this.targetHeaderRef() ?? this.namedTemplate('targetheader'));

  private readonly _sourceSelected = signal<Set<T>>(new Set());
  readonly sourceSelected = this._sourceSelected.asReadonly();
  private readonly _targetSelected = signal<Set<T>>(new Set());
  readonly targetSelected = this._targetSelected.asReadonly();

  private readonly _sourceFilterText = signal('');
  readonly sourceFilterText = this._sourceFilterText.asReadonly();
  private readonly _targetFilterText = signal('');
  readonly targetFilterText = this._targetFilterText.asReadonly();

  private readonly _sourceFocusedIndex = signal(0);
  readonly sourceFocusedIndex = this._sourceFocusedIndex.asReadonly();
  private readonly _targetFocusedIndex = signal(0);
  readonly targetFocusedIndex = this._targetFocusedIndex.asReadonly();

  readonly onMoveToTarget = output<T[]>();
  readonly onMoveToSource = output<T[]>();
  readonly onSourceReorder = output<T[]>();
  readonly onTargetReorder = output<T[]>();

  readonly containerClass = computed(() => {
    const base = this.responsive() ? 'flex flex-col md:flex-row items-stretch md:items-center gap-3' : 'flex items-center gap-3';
    return `${base} ${this.styleClass()}`;
  });

  readonly listClass = computed(() => {
    const base = 'max-h-72 overflow-auto py-1 min-h-8';
    return this.stripedRows() ? `${base} [&>li:nth-child(even)]:bg-(--f-content-hover-background)` : base;
  });

  private matchesFilter(item: T, query: string): boolean {
    const fields = this.filterBy().split(',').map(f => f.trim()).filter(Boolean);
    if (!fields.length) return String(item ?? '').toLowerCase().includes(query);
    if (item === null || typeof item !== 'object') return String(item ?? '').toLowerCase().includes(query);
    const rec = item as Record<string, unknown>;
    return fields.some(f => String(rec[f] ?? '').toLowerCase().includes(query));
  }

  readonly filteredSource = computed(() => {
    const q = this.sourceFilterText().trim().toLowerCase();
    return q ? this.source().filter(i => this.matchesFilter(i, q)) : this.source();
  });

  readonly filteredTarget = computed(() => {
    const q = this.targetFilterText().trim().toLowerCase();
    return q ? this.target().filter(i => this.matchesFilter(i, q)) : this.target();
  });

  private zoneModel(zone: PickListZone) { return zone === 'source' ? this.source : this.target; }
  private zoneSelectedSig(zone: PickListZone) { return zone === 'source' ? this._sourceSelected : this._targetSelected; }
  private zoneFiltered(zone: PickListZone) { return zone === 'source' ? this.filteredSource() : this.filteredTarget(); }

  itemClass(zone: PickListZone, item: T): string {
    const parts: string[] = [];
    const selected = this.zoneSelectedSig(zone)().has(item);
    parts.push(selected ? 'bg-(--f-highlight-background) text-(--f-highlight-color)' : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)');
    if (this._dropTarget() === item) {
      parts.push(this._dropPosition() === 'before' ? 'border-t-2 border-primary' : 'border-b-2 border-primary');
    }
    return parts.join(' ');
  }

  onSourceFilterInput(e: Event): void { this._sourceFilterText.set((e.target as HTMLInputElement).value); }
  onTargetFilterInput(e: Event): void { this._targetFilterText.set((e.target as HTMLInputElement).value); }

  onItemClick(zone: PickListZone, item: T, index: number): void {
    if (this.disabled()) return;
    if (zone === 'source') this._sourceFocusedIndex.set(index); else this._targetFocusedIndex.set(index);
    this.toggleSelect(zone, item);
  }

  private toggleSelect(zone: PickListZone, item: T): void {
    this.zoneSelectedSig(zone).update(s => {
      const next = new Set(s);
      next.has(item) ? next.delete(item) : next.add(item);
      return next;
    });
  }

  moveToTarget(): void {
    const moving = [...this.sourceSelected()];
    if (!moving.length) return;
    this.source.set(this.source().filter(i => !this.sourceSelected().has(i)));
    this.target.set([...this.target(), ...moving]);
    this._sourceSelected.set(new Set());
    this.onMoveToTarget.emit(moving);
  }

  moveAllToTarget(): void {
    const moving = this.source();
    if (!moving.length) return;
    this.target.set([...this.target(), ...moving]);
    this.source.set([]);
    this._sourceSelected.set(new Set());
    this.onMoveToTarget.emit(moving);
  }

  moveToSource(): void {
    const moving = [...this.targetSelected()];
    if (!moving.length) return;
    this.target.set(this.target().filter(i => !this.targetSelected().has(i)));
    this.source.set([...this.source(), ...moving]);
    this._targetSelected.set(new Set());
    this.onMoveToSource.emit(moving);
  }

  moveAllToSource(): void {
    const moving = this.target();
    if (!moving.length) return;
    this.source.set([...this.source(), ...moving]);
    this.target.set([]);
    this._targetSelected.set(new Set());
    this.onMoveToSource.emit(moving);
  }

  onKeyDown(e: KeyboardEvent, zone: PickListZone, item: T, index: number): void {
    if (this.disabled()) return;
    const len = this.zoneFiltered(zone).length;
    const focusedSig = zone === 'source' ? this._sourceFocusedIndex : this._targetFocusedIndex;

    if (e.altKey && e.key === 'ArrowRight' && zone === 'source') {
      e.preventDefault();
      if (!this.sourceSelected().has(item)) this.toggleSelect('source', item);
      this.moveToTarget();
      return;
    }
    if (e.altKey && e.key === 'ArrowLeft' && zone === 'target') {
      e.preventDefault();
      if (!this.targetSelected().has(item)) this.toggleSelect('target', item);
      this.moveToSource();
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusedSig.set(Math.min(index + 1, len - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        focusedSig.set(Math.max(index - 1, 0));
        break;
      case 'Home':
        e.preventDefault();
        focusedSig.set(0);
        break;
      case 'End':
        e.preventDefault();
        focusedSig.set(len - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.toggleSelect(zone, item);
        break;
    }
  }

  private readonly _dragItem = signal<T | null>(null);
  private readonly _dragZone = signal<PickListZone | null>(null);
  private readonly _dropTarget = signal<T | null>(null);
  private readonly _dropZone = signal<PickListZone | null>(null);
  private readonly _dropPosition = signal<PickListDropPosition | null>(null);

  onDragStart(e: DragEvent, item: T, zone: PickListZone): void {
    if (!this.dragdrop() || this.disabled()) { e.preventDefault(); return; }
    e.dataTransfer?.setData('text/plain', '');
    this._dragItem.set(item);
    this._dragZone.set(zone);
  }

  onDragOver(e: DragEvent, item: T, zone: PickListZone): void {
    if (!this.dragdrop() || !this._dragItem()) return;
    e.preventDefault();
    e.stopPropagation();
    if (this._dragItem() === item) return;
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const position: PickListDropPosition = e.clientY - rect.top < rect.height / 2 ? 'before' : 'after';
    this._dropTarget.set(item);
    this._dropZone.set(zone);
    this._dropPosition.set(position);
  }

  onDragLeave(_e: DragEvent, item: T): void {
    if (this._dropTarget() === item) {
      this._dropTarget.set(null);
      this._dropZone.set(null);
      this._dropPosition.set(null);
    }
  }

  onDrop(e: DragEvent, item: T, zone: PickListZone): void {
    e.preventDefault();
    e.stopPropagation();
    const dragItem = this._dragItem();
    const dragZone = this._dragZone();
    const position = this._dropPosition();
    if (dragItem && dragZone && position && this._dropTarget() === item && this._dropZone() === zone) {
      this.performDrop(dragItem, dragZone, item, zone, position);
    }
    this.clearDragState();
  }

  onZoneDragOver(e: DragEvent, zone: PickListZone): void {
    if (!this.dragdrop() || !this._dragItem()) return;
    e.preventDefault();
    this._dropTarget.set(null);
    this._dropZone.set(zone);
    this._dropPosition.set('after');
  }

  onZoneDrop(e: DragEvent, zone: PickListZone): void {
    e.preventDefault();
    const dragItem = this._dragItem();
    const dragZone = this._dragZone();
    if (dragItem && dragZone && this._dropTarget() === null && this._dropZone() === zone) {
      this.performAppend(dragItem, dragZone, zone);
    }
    this.clearDragState();
  }

  protected clearDragState(): void {
    this._dragItem.set(null);
    this._dragZone.set(null);
    this._dropTarget.set(null);
    this._dropZone.set(null);
    this._dropPosition.set(null);
  }

  private performDrop(dragItem: T, dragZone: PickListZone, dropItem: T, dropZone: PickListZone, position: PickListDropPosition): void {
    if (dragZone === dropZone) {
      const model = this.zoneModel(dragZone);
      const list = [...model()];
      const from = list.indexOf(dragItem);
      if (from === -1) return;
      list.splice(from, 1);
      let to = list.indexOf(dropItem);
      if (position === 'after') to += 1;
      list.splice(Math.max(to, 0), 0, dragItem);
      model.set(list);
      dragZone === 'source' ? this.onSourceReorder.emit(list) : this.onTargetReorder.emit(list);
      return;
    }
    this.transferItem(dragItem, dragZone, dropZone, dropItem, position);
  }

  private performAppend(dragItem: T, dragZone: PickListZone, dropZone: PickListZone): void {
    if (dragZone === dropZone) return;
    this.transferItem(dragItem, dragZone, dropZone, null, 'after');
  }

  private transferItem(dragItem: T, dragZone: PickListZone, dropZone: PickListZone, dropItem: T | null, position: PickListDropPosition): void {
    const fromModel = this.zoneModel(dragZone);
    const toModel = this.zoneModel(dropZone);
    const fromList = fromModel().filter(i => i !== dragItem);
    fromModel.set(fromList);
    const toList = [...toModel()];
    if (dropItem === null) {
      toList.push(dragItem);
    } else {
      let to = toList.indexOf(dropItem);
      if (position === 'after') to += 1;
      toList.splice(Math.max(to, 0), 0, dragItem);
    }
    toModel.set(toList);
    this._sourceSelected.update(s => { const n = new Set(s); n.delete(dragItem); return n; });
    this._targetSelected.update(s => { const n = new Set(s); n.delete(dragItem); return n; });
    dropZone === 'target' ? this.onMoveToTarget.emit([dragItem]) : this.onMoveToSource.emit([dragItem]);
  }
}
