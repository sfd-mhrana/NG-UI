import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  input,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { ScrollerComponent } from '../scroller/scroller.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { OverflowTitleDirective } from '../shared/overflow-title.directive';

export type FListboxFilterMatchMode = 'contains' | 'startsWith' | 'endsWith' | 'equals' | 'notEquals';

export interface ListboxChangeEvent {
  originalEvent: Event;
  value: unknown;
}

type FListboxFlatItem =
  | { kind: 'option'; option: unknown }
  | { kind: 'group'; label: string };

@Component({
  selector: 'f-listbox',
  imports: [OverflowTitleDirective, UiIconComponent, NgTemplateOutlet, ScrollerComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ListboxComponent), multi: true }],
  host: { class: 'block' },
  template: `
    <div
      class="w-full border border-(--f-content-border-color) rounded-lg bg-(--f-content-background) overflow-hidden shadow-sm"
      [class.opacity-60]="isDisabled()"
      [class.pointer-events-none]="isDisabled()"
    >
      @if (headerTpl()) {
        <div class="border-b border-(--f-content-border-color)">
          <ng-container [ngTemplateOutlet]="headerTpl()" />
        </div>
      }
      @if (filter()) {
        <div class="p-2 border-b border-(--f-content-border-color)">
          @if (filterTpl()) {
            <ng-container [ngTemplateOutlet]="filterTpl()" [ngTemplateOutletContext]="{ $implicit: filterText(), filter: setFilterFn }" />
          } @else {
            <div class="flex items-center gap-2 px-2 py-1.5 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)">
              <ui-icon name="search" class="text-xs text-(--f-text-muted-color) shrink-0"></ui-icon>
              <input
                type="text"
                class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
                [placeholder]="filterPlaceholder()"
                [value]="filterText()"
                (input)="onFilterInput($event)"
              />
              @if (filterText()) {
                <button type="button" class="inline-flex items-center text-(--f-text-muted-color) hover:text-(--f-text-hover-color)" (click)="clearFilter()">
                  <ui-icon name="times" class="text-xs"></ui-icon>
                </button>
              }
            </div>
          }
        </div>
      }
      @if (multiple() && selectAll() && flatItems().length) {
        <button type="button"
          class="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 border-b border-(--f-content-border-color) text-(--f-text-color) hover:bg-(--f-content-hover-background) transition-colors cursor-pointer"
          (click)="toggleSelectAll($event)">
          <div class="w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors"
            [class]="allFilteredSelected() ? 'bg-primary border-primary' : 'border-(--f-form-field-border-color) bg-(--f-form-field-background)'">
            @if (allFilteredSelected()) {
              <ui-icon name="check" class="text-[9px] text-primary-contrast"></ui-icon>
            }
          </div>
          <span fOverflowTitle class="flex-1 truncate font-medium">Select All</span>
        </button>
      }

      <div
        role="listbox"
        [attr.aria-multiselectable]="multiple()"
        [attr.aria-activedescendant]="activeDescendantId()"
        tabindex="0"
        (keydown)="onKeyDown($event)"
        class="overflow-auto"
        [style.max-height]="listStyle()?.['max-height'] || '12rem'"
      >
        @if (virtualScroll()) {
          <f-scroller [items]="flatItems()" [itemSize]="virtualScrollItemSize()" [scrollHeight]="listStyle()?.['max-height'] || '12rem'">
            <ng-template let-item let-i="index">
              <ng-container [ngTemplateOutlet]="rowTpl" [ngTemplateOutletContext]="{ $implicit: item, index: i }" />
            </ng-template>
          </f-scroller>
        } @else {
          <div class="divide-y divide-(--f-content-border-color)">
            @for (item of flatItems(); track $index) {
              <ng-container [ngTemplateOutlet]="rowTpl" [ngTemplateOutletContext]="{ $implicit: item, index: $index }" />
            } @empty {
              @if (filterText() && emptyFilterTpl()) {
                <ng-container [ngTemplateOutlet]="emptyFilterTpl()" />
              } @else if (emptyTpl()) {
                <ng-container [ngTemplateOutlet]="emptyTpl()" />
              } @else {
                <div class="py-8 flex flex-col items-center gap-2 text-(--f-text-muted-color)">
                  <ui-icon name="inbox" class="text-xl"></ui-icon>
                  <span class="text-sm">{{ filterText() ? emptyFilterMessage() : emptyMessage() }}</span>
                </div>
              }
            }
          </div>
        }
      </div>

      @if (footerTpl()) {
        <div class="border-t border-(--f-content-border-color)">
          <ng-container [ngTemplateOutlet]="footerTpl()" />
        </div>
      }
    </div>

    <ng-template #rowTpl let-item let-i="index">
      @if (item.kind === 'group') {
        <div class="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-(--f-text-muted-color) bg-(--f-content-hover-background)">
          @if (groupTpl()) {
            <ng-container [ngTemplateOutlet]="groupTpl()" [ngTemplateOutletContext]="{ $implicit: item.label }" />
          } @else {
            {{ item.label }}
          }
        </div>
      } @else {
        <div
          [id]="listId() + '-' + optionIndexOf(item.option)"
          role="option"
          [attr.aria-selected]="isSelected(item.option)"
          [attr.aria-disabled]="isOptionDisabled(item.option) ? true : null"
          class="flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors text-sm select-none"
          [class]="optionClass(item.option)"
          (click)="onOptionClick($event, item.option)"
          (mouseenter)="onOptionMouseEnter(item.option)"
        >
          @if (multiple()) {
            <span
              class="w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors"
              [class]="isSelected(item.option) ? 'bg-primary border-primary' : 'border-(--f-form-field-border-color) bg-(--f-form-field-background)'"
            >
              @if (isSelected(item.option)) {
                <ui-icon name="check" class="text-[10px] text-primary-contrast"></ui-icon>
              }
            </span>
          } @else {
            @if (isSelected(item.option)) {
              <ui-icon name="check" class="text-xs text-primary shrink-0"></ui-icon>
            } @else {
              <span class="w-3 h-3 shrink-0"></span>
            }
          }
          <span fOverflowTitle class="flex-1 truncate">
            @if (itemTpl()) {
              <ng-container [ngTemplateOutlet]="itemTpl()" [ngTemplateOutletContext]="{ $implicit: item.option }" />
            } @else {
              {{ getOptionLabel(item.option) }}
            }
          </span>
        </div>
      }
    </ng-template>
  `,
})
export class ListboxComponent implements ControlValueAccessor {
  readonly options = input<unknown[]>([]);
  readonly optionLabel = input<string>('label');
  readonly optionValue = input<string>('value');
  readonly optionDisabled = input<string>('');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('');
  readonly filterMatchMode = input<FListboxFilterMatchMode>('contains');
  readonly filterPlaceholder = input<string>('Search...');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly listStyle = input<Record<string, string> | null>(null);
  readonly metaKeySelection = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input<string>('No results');
  readonly emptyFilterMessage = input<string>('No results found');
  readonly selectAll = input(false, { transform: booleanAttribute });
  readonly group = input(false, { transform: booleanAttribute });
  readonly optionGroupLabel = input<string>('label');
  readonly optionGroupChildren = input<string>('items');
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(40);
  readonly inputId = input<string>('');
  readonly styleClass = input<string>('');

  readonly onChange = output<ListboxChangeEvent>();
  readonly onSelectAllChange = output<boolean>();

  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();
  private readonly _value = signal<unknown>(null);
  private readonly _focusedOptionIndex = signal(-1);
  readonly focusedOptionIndex = this._focusedOptionIndex.asReadonly();

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly itemRef = contentChild<TemplateRef<unknown>>('item');
  readonly groupRef = contentChild<TemplateRef<unknown>>('group');
  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly emptyFilterRef = contentChild<TemplateRef<unknown>>('emptyfilter');
  readonly filterRef = contentChild<TemplateRef<unknown>>('filter');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return this.fTemplates().find(t => t.fTemplate() === name)?.templateRef ?? null;
  }

  readonly itemTpl = computed<TemplateRef<unknown> | null>(() => this.itemRef() ?? this.namedTemplate('item'));
  readonly groupTpl = computed<TemplateRef<unknown> | null>(() => this.groupRef() ?? this.namedTemplate('group'));
  readonly headerTpl = computed<TemplateRef<unknown> | null>(() => this.headerRef() ?? this.namedTemplate('header'));
  readonly footerTpl = computed<TemplateRef<unknown> | null>(() => this.footerRef() ?? this.namedTemplate('footer'));
  readonly emptyTpl = computed<TemplateRef<unknown> | null>(() => this.emptyRef() ?? this.namedTemplate('empty'));
  readonly emptyFilterTpl = computed<TemplateRef<unknown> | null>(() => this.emptyFilterRef() ?? this.namedTemplate('emptyfilter'));
  readonly filterTpl = computed<TemplateRef<unknown> | null>(() => this.filterRef() ?? this.namedTemplate('filter'));

  readonly listId = computed(() => `${this.inputId() || 'f-listbox'}-list`);
  readonly setFilterFn = (v: string) => this._filterText.set(v);

  readonly filterFieldList = computed(() => {
    const by = this.filterBy();
    return by ? by.split(',').map(f => f.trim()).filter(Boolean) : [this.optionLabel()];
  });

  private matchesFilter(raw: unknown, query: string): boolean {
    const s = String(raw ?? '').toLowerCase();
    const q = query.toLowerCase();
    switch (this.filterMatchMode()) {
      case 'startsWith': return s.startsWith(q);
      case 'endsWith': return s.endsWith(q);
      case 'equals': return s === q;
      case 'notEquals': return s !== q;
      case 'contains':
      default: return s.includes(q);
    }
  }

  private optionMatchesQuery(opt: unknown, query: string): boolean {
    if (!query) return true;
    if (opt === null || typeof opt !== 'object') return this.matchesFilter(opt, query);
    const rec = opt as Record<string, unknown>;
    return this.filterFieldList().some(f => this.matchesFilter(rec[f], query));
  }

  readonly filteredOptions = computed(() => {
    const q = this.filterText();
    const opts = this.options();
    if (!q) return opts;
    return opts.filter(o => this.optionMatchesQuery(o, q));
  });

  readonly flatItems = computed<FListboxFlatItem[]>(() => {
    const q = this.filterText();
    if (!this.group()) {
      return this.filteredOptions().map(o => ({ kind: 'option', option: o }) as FListboxFlatItem);
    }
    const groups = this.options() as Record<string, unknown>[];
    const out: FListboxFlatItem[] = [];
    for (const g of groups) {
      const children = (g[this.optionGroupChildren()] as unknown[]) ?? [];
      const filteredChildren = q ? children.filter(o => this.optionMatchesQuery(o, q)) : children;
      if (!filteredChildren.length) continue;
      out.push({ kind: 'group', label: String(g[this.optionGroupLabel()] ?? '') });
      for (const c of filteredChildren) out.push({ kind: 'option', option: c });
    }
    return out;
  });

  readonly navigableOptions = computed(() =>
    this.flatItems()
      .filter((i): i is { kind: 'option'; option: unknown } => i.kind === 'option')
      .map(i => i.option),
  );

  readonly activeDescendantId = computed(() => {
    const idx = this._focusedOptionIndex();
    return idx >= 0 ? `${this.listId()}-${idx}` : null;
  });

  optionIndexOf(opt: unknown): number {
    return this.navigableOptions().indexOf(opt);
  }

  onOptionMouseEnter(opt: unknown): void {
    this._focusedOptionIndex.set(this.optionIndexOf(opt));
  }

  onFilterInput(e: Event): void {
    this._filterText.set((e.target as HTMLInputElement).value);
  }

  clearFilter(): void {
    this._filterText.set('');
  }

  getOptionLabel(opt: unknown): string {
    if (!opt) return '';
    if (typeof opt !== 'object') return String(opt);
    return String((opt as Record<string, unknown>)[this.optionLabel()] ?? '');
  }

  getOptionValue(opt: unknown): unknown {
    if (!opt || typeof opt !== 'object') return opt;
    return (opt as Record<string, unknown>)[this.optionValue()];
  }

  isOptionDisabled(opt: unknown): boolean {
    const field = this.optionDisabled();
    if (!field || opt === null || typeof opt !== 'object') return false;
    return !!(opt as Record<string, unknown>)[field];
  }

  isSelected(opt: unknown): boolean {
    const v = this.getOptionValue(opt);
    const cur = this._value();
    if (this.multiple()) return Array.isArray(cur) && cur.includes(v);
    return cur === v;
  }

  optionClass(opt: unknown): string {
    if (this.isOptionDisabled(opt)) return 'opacity-50 cursor-not-allowed';
    const focused = this.optionIndexOf(opt) === this._focusedOptionIndex();
    if (this.isSelected(opt)) {
      return focused
        ? 'bg-(--f-highlight-focus-background) text-(--f-highlight-focus-color) font-medium'
        : 'bg-(--f-highlight-background) text-(--f-highlight-color) font-medium';
    }
    return focused
      ? 'bg-(--f-content-hover-background) text-(--f-text-color)'
      : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)';
  }

  readonly allFilteredSelected = computed(() => {
    const selectable = this.filteredOptions().filter(o => !this.isOptionDisabled(o));
    return selectable.length > 0 && selectable.every(o => this.isSelected(o));
  });

  toggleSelectAll(e: Event): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    const selectable = this.filteredOptions().filter(o => !this.isOptionDisabled(o));
    const selectableValues = selectable.map(o => this.getOptionValue(o));
    const cur = Array.isArray(this._value()) ? (this._value() as unknown[]) : [];
    const selectingAll = !this.allFilteredSelected();
    const next = selectingAll
      ? [...cur, ...selectableValues.filter(v => !cur.includes(v))]
      : cur.filter(v => !selectableValues.includes(v));
    this._value.set(next);
    this._onChange(next);
    this.onChange.emit({ originalEvent: e, value: next });
    this.onSelectAllChange.emit(selectingAll);
  }

  onOptionClick(e: Event, opt: unknown): void {
    if (this.isDisabled() || this.isOptionDisabled(opt)) return;
    const v = this.getOptionValue(opt);
    let newVal: unknown;

    if (this.multiple()) {
      const cur = Array.isArray(this._value()) ? [...(this._value() as unknown[])] : [];
      const idx = cur.indexOf(v);
      if (idx >= 0) cur.splice(idx, 1); else cur.push(v);
      newVal = cur;
    } else {
      newVal = this._value() === v ? null : v;
    }

    this._value.set(newVal);
    this._focusedOptionIndex.set(this.optionIndexOf(opt));
    this._onChange(newVal);
    this._onTouched();
    this.onChange.emit({ originalEvent: e, value: newVal });
  }

  private moveFocus(delta: number): void {
    const len = this.navigableOptions().length;
    if (!len) return;
    const cur = this._focusedOptionIndex();
    const next = cur < 0 ? (delta > 0 ? 0 : len - 1) : Math.min(len - 1, Math.max(0, cur + delta));
    this._focusedOptionIndex.set(next);
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.moveFocus(-1);
        break;
      case 'Home':
        event.preventDefault();
        this._focusedOptionIndex.set(0);
        break;
      case 'End':
        event.preventDefault();
        this._focusedOptionIndex.set(this.navigableOptions().length - 1);
        break;
      case ' ':
      case 'Enter': {
        event.preventDefault();
        const opt = this.navigableOptions()[this._focusedOptionIndex()];
        if (opt !== undefined) this.onOptionClick(event, opt);
        break;
      }
    }
  }

  writeValue(val: unknown): void { this._value.set(val ?? (this.multiple() ? [] : null)); }
  registerOnChange(fn: (v: unknown) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
