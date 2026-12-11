import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ScrollerComponent } from '../scroller/scroller.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import {
  overlayPlacementStyle,
  overlayPosition,
} from '../shared/overlay-position';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { OverflowTitleDirective } from '../shared/overflow-title.directive';

export type FSelectFilterMatchMode =
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'notEquals';
export type FSelectAppendTo = 'self' | 'body';

type FSelectFlatItem =
  | { kind: 'option'; option: unknown }
  | { kind: 'group'; label: string };

@Component({
  selector: 'f-select',
  imports: [OverflowTitleDirective, UiIconComponent, NgTemplateOutlet, ScrollerComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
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
      <button
        #trigger
        type="button"
        data-select-trigger
        [id]="editable() ? null : inputId()"
        [disabled]="isDisabled() || loading()"
        (click)="toggleOpen()"
        (keydown)="onTriggerKeyDown($event)"
        (focus)="onFocus.emit($event)"
        [class]="triggerClass()"
        role="combobox"
        [attr.aria-haspopup]="'listbox'"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? listId() : null"
        [attr.aria-activedescendant]="activeDescendantId()"
        [attr.aria-invalid]="invalid() ? true : null"
        [attr.aria-readonly]="readonly() ? true : null"
      >
        @if (editable()) {
          <input
            #editableInputEl
            type="text"
            [id]="inputId()"
            class="flex-1 min-w-0 bg-transparent focus:outline-none truncate"
            [placeholder]="placeholder()"
            [value]="editableText()"
            [readOnly]="readonly()"
            (input)="onEditableInput($any($event.target).value)"
            (keydown)="onTriggerKeyDown($event)"
            (click)="$event.stopPropagation()"
          />
        } @else if (selectedItemTpl() && selectedOption() != null) {
          <span fOverflowTitle class="flex-1 min-w-0 truncate text-left">
            <ng-container
              [ngTemplateOutlet]="selectedItemTpl()"
              [ngTemplateOutletContext]="{ $implicit: selectedOption() }"
            />
          </span>
        } @else {
          <span fOverflowTitle
            data-select-label
            class="flex-1 min-w-0 truncate text-left"
            [class.text-(--f-form-field-placeholder-color)]="!selectedLabel()"
            >{{ selectedLabel() || placeholder() }}</span
          >
        }
        <span class="flex items-center gap-1 shrink-0">
          @if (showClear() && value() != null && !isDisabled() && !readonly()) {
            <ui-icon
              [name]="clearIcon()"
              class="text-xs text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) shrink-0"
              (click)="clear($event)"
            ></ui-icon>
          }
          @if (loading()) {
            <ui-icon
              [name]="loadingIcon()"
              [spin]="true"
              class="text-xs text-(--f-form-field-placeholder-color) shrink-0"
            ></ui-icon>
          } @else {
            <ui-icon
              [name]="dropdownIcon()"
              class="text-xs text-(--f-form-field-placeholder-color) transition-transform duration-[var(--f-transition-duration)] shrink-0"
              [class.rotate-180]="open()"
            ></ui-icon>
          }
        </span>
      </button>

      @if (open()) {
        <div #panel [class]="panelClass()" [style]="panelStyle()">
          @if (headerTpl()) {
            <div class="border-b border-(--f-content-border-color)">
              <ng-container [ngTemplateOutlet]="headerTpl()" />
            </div>
          }
          @if (filter()) {
            <div class="p-2 border-b border-(--f-content-border-color)">
              @if (filterTpl()) {
                <ng-container
                  [ngTemplateOutlet]="filterTpl()"
                  [ngTemplateOutletContext]="{
                    $implicit: filterText(),
                    filter: setFilterFn,
                  }"
                />
              } @else {
                <div
                  class="flex items-center gap-2 px-2 py-1.5 bg-(--f-content-hover-background) rounded-lg border border-(--f-content-border-color)"
                >
                  <ui-icon
                    name="search"
                    class="text-xs text-(--f-text-muted-color) shrink-0"
                  ></ui-icon>
                  <input
                    #filterInput
                    type="text"
                    class="flex-1 text-sm bg-transparent focus:outline-none text-(--f-text-color) placeholder:text-(--f-form-field-placeholder-color)"
                    [placeholder]="filterPlaceholder()"
                    [value]="filterText()"
                    (input)="setFilter($any($event.target).value)"
                    (keydown)="onTriggerKeyDown($event)"
                    (click)="$event.stopPropagation()"
                  />
                </div>
              }
            </div>
          }
          <div
            data-select-list
            [id]="listId()"
            role="listbox"
            class="flex-1 min-h-0 max-h-56 overflow-auto py-1"
          >
            @if (loading()) {
              @if (loaderTpl()) {
                <ng-container [ngTemplateOutlet]="loaderTpl()" />
              } @else {
                <div class="py-6 flex flex-col items-center gap-2">
                  <ui-icon
                    [name]="loadingIcon()"
                    [spin]="true"
                    class="text-xl text-(--f-text-muted-color)"
                  ></ui-icon>
                </div>
              }
            } @else if (virtualScroll()) {
              <f-scroller
                [items]="flatItems()"
                [itemSize]="virtualScrollItemSize()"
                scrollHeight="14rem"
              >
                <ng-template let-item let-i="index">
                  <ng-container
                    [ngTemplateOutlet]="rowTpl"
                    [ngTemplateOutletContext]="{ $implicit: item, index: i }"
                  />
                </ng-template>
              </f-scroller>
            } @else {
              @for (item of flatItems(); track $index) {
                <ng-container
                  [ngTemplateOutlet]="rowTpl"
                  [ngTemplateOutletContext]="{ $implicit: item, index: $index }"
                />
              } @empty {
                <ng-container [ngTemplateOutlet]="emptyStateTpl" />
              }
            }
          </div>
          @if (footerTpl()) {
            <div class="border-t border-(--f-content-border-color)">
              <ng-container [ngTemplateOutlet]="footerTpl()" />
            </div>
          }
        </div>
      }
    </div>

    <ng-template #rowTpl let-item let-i="index">
      @if (item.kind === 'group') {
        <div
          class="h-full flex items-center px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-(--f-text-muted-color) bg-(--f-content-hover-background)"
        >
          @if (groupTpl()) {
            <ng-container
              [ngTemplateOutlet]="groupTpl()"
              [ngTemplateOutletContext]="{ $implicit: item.label }"
            />
          } @else {
            {{ item.label }}
          }
        </div>
      } @else {
        <button
          type="button"
          [id]="listId() + '-' + optionIndexOf(item.option)"
          role="option"
          [attr.aria-selected]="getOptionValue(item.option) === value()"
          class="h-full w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors cursor-pointer"
          [class]="optionRowClass(item.option)"
          (click)="selectOption(item.option)"
          (mouseenter)="onOptionMouseEnter(item.option)"
        >
          @if (checkmark() && getOptionValue(item.option) === value()) {
            <ui-icon name="check" class="text-xs shrink-0"></ui-icon>
          }
          <span fOverflowTitle class="flex-1 truncate">
            @if (itemTpl()) {
              <ng-container
                [ngTemplateOutlet]="itemTpl()"
                [ngTemplateOutletContext]="{ $implicit: item.option }"
              />
            } @else {
              {{ getOptionLabel(item.option) }}
            }
          </span>
          @if (!checkmark() && getOptionValue(item.option) === value()) {
            <ui-icon name="check" class="text-xs shrink-0"></ui-icon>
          }
        </button>
      }
    </ng-template>

    <ng-template #emptyStateTpl>
      @if (filterText() && emptyFilterTpl()) {
        <ng-container [ngTemplateOutlet]="emptyFilterTpl()" />
      } @else if (filterText()) {
        <div class="py-6 flex flex-col items-center gap-2">
          <ui-icon
            name="search"
            class="text-2xl text-(--f-text-muted-color)"
          ></ui-icon>
          <span class="text-sm text-(--f-text-muted-color)">{{
            emptyFilterMessage()
          }}</span>
        </div>
      } @else if (emptyTpl()) {
        <ng-container [ngTemplateOutlet]="emptyTpl()" />
      } @else {
        <div class="py-6 flex flex-col items-center gap-2">
          <ui-icon
            name="inbox"
            class="text-2xl text-(--f-text-muted-color)"
          ></ui-icon>
          <span class="text-sm text-(--f-text-muted-color)">{{
            emptyMessage()
          }}</span>
        </div>
      }
    </ng-template>
  `,
})
export class SelectComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef);

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
    afterNextRender(() => {
      if (!this.autofocus()) return;
      const el =
        this._editableInputRef()?.nativeElement ??
        this._triggerRef()?.nativeElement;
      el?.focus();
    });

    effect(() => {
      const idx = this._focusedOptionIndex();
      if (!this.open() || idx < 0) return;
      const id = `${this.listId()}-${idx}`;
      queueMicrotask(() =>
        document.getElementById(id)?.scrollIntoView({ block: 'nearest' }),
      );
    });

    effect(() => {
      if (this.open() && this.filter() && this.autofocusFilter()) {
        queueMicrotask(() => this._filterInputRef()?.nativeElement.focus());
      }
    });
  }

  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this._el.nativeElement.contains(e.target)) {
      this.closeList();
    }
  }

  readonly options = input<unknown[]>([]);
  readonly optionLabel = input<string>('label');
  readonly optionValue = input<string>('value');
  readonly placeholder = input<string>('Select');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('');
  readonly filterMatchMode = input<FSelectFilterMatchMode>('contains');
  readonly filterLocale = input<string>('');
  readonly filterPlaceholder = input<string>('Search...');
  readonly resetFilterOnHide = input(false, { transform: booleanAttribute });
  readonly autofocusFilter = input(true, { transform: booleanAttribute });
  readonly emptyMessage = input<string>('No options');
  readonly emptyFilterMessage = input<string>('No results found');
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingIcon = input<string>('loader-circle');
  readonly dropdownIcon = input<string>('chevron-down');
  readonly clearIcon = input<string>('x');
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly appendTo = input<FSelectAppendTo>('body');
  readonly editable = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly checkmark = input(false, { transform: booleanAttribute });
  readonly group = input(false, { transform: booleanAttribute });
  readonly optionGroupLabel = input<string>('label');
  readonly optionGroupChildren = input<string>('items');
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(36);
  readonly lazy = input(false, { transform: booleanAttribute });
  /**
   * Full option object for the current `value()`, supplied by the consumer.
   * Pinned into the option pool (deduped by `optionValue`) whenever a lazy-loaded
   * or filtered `options()` page doesn't happen to contain it, so the trigger
   * label, checkmark and list row always resolve correctly on edit forms.
   */
  readonly selectedObject = input<unknown | null>(null);

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  readonly onFilter = output<{ filter: string }>();
  readonly onChange = output<unknown>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onBlur = output<void>();
  readonly onFocus = output<FocusEvent>();
  readonly onClear = output<void>();
  readonly onLazyLoad = output<{ filter: string }>();

  private readonly _value = signal<unknown>(null);
  readonly value = this._value.asReadonly();
  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();
  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();
  private readonly _focusedOptionIndex = signal(-1);
  readonly focusedOptionIndex = this._focusedOptionIndex.asReadonly();

  private readonly _triggerRef =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly _editableInputRef =
    viewChild<ElementRef<HTMLInputElement>>('editableInputEl');
  private readonly _filterInputRef =
    viewChild<ElementRef<HTMLInputElement>>('filterInput');
  private readonly _panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly _placement = overlayPosition({
    active: () => this.open() && this.appendTo() === 'body',
    anchor: () => this._triggerRef()?.nativeElement,
    panel: () => this._panelRef()?.nativeElement,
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

  readonly selectedItemRef = contentChild<TemplateRef<unknown>>('selectedItem');
  readonly itemRef = contentChild<TemplateRef<unknown>>('item');
  readonly groupRef = contentChild<TemplateRef<unknown>>('group');
  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly emptyFilterRef = contentChild<TemplateRef<unknown>>('emptyfilter');
  readonly loaderRef = contentChild<TemplateRef<unknown>>('loader');
  readonly filterRef = contentChild<TemplateRef<unknown>>('filter');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return (
      this.fTemplates().find((t) => t.fTemplate() === name)?.templateRef ?? null
    );
  }

  readonly selectedItemTpl = computed<TemplateRef<unknown> | null>(
    () => this.selectedItemRef() ?? this.namedTemplate('selectedItem'),
  );
  readonly itemTpl = computed<TemplateRef<unknown> | null>(
    () => this.itemRef() ?? this.namedTemplate('item'),
  );
  readonly groupTpl = computed<TemplateRef<unknown> | null>(
    () => this.groupRef() ?? this.namedTemplate('group'),
  );
  readonly headerTpl = computed<TemplateRef<unknown> | null>(
    () => this.headerRef() ?? this.namedTemplate('header'),
  );
  readonly footerTpl = computed<TemplateRef<unknown> | null>(
    () => this.footerRef() ?? this.namedTemplate('footer'),
  );
  readonly emptyTpl = computed<TemplateRef<unknown> | null>(
    () => this.emptyRef() ?? this.namedTemplate('empty'),
  );
  readonly emptyFilterTpl = computed<TemplateRef<unknown> | null>(
    () => this.emptyFilterRef() ?? this.namedTemplate('emptyfilter'),
  );
  readonly loaderTpl = computed<TemplateRef<unknown> | null>(
    () => this.loaderRef() ?? this.namedTemplate('loader'),
  );
  readonly filterTpl = computed<TemplateRef<unknown> | null>(
    () => this.filterRef() ?? this.namedTemplate('filter'),
  );

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly setFilterFn = (v: string) => this.setFilter(v);

  setFilter(v: string): void {
    this._filterText.set(v);
    this._focusedOptionIndex.set(-1);
    this.onFilter.emit({ filter: v });
    if (this.lazy()) this.onLazyLoad.emit({ filter: v });
  }

  readonly listId = computed(() => `${this.inputId() || 'f-select'}-list`);

  readonly filterFieldList = computed(() => {
    const by = this.filterBy();
    return by
      ? by
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean)
      : [this.optionLabel()];
  });

  private matchesFilter(raw: unknown, query: string): boolean {
    const locale = this.filterLocale() || undefined;
    const s = locale
      ? String(raw ?? '').toLocaleLowerCase(locale)
      : String(raw ?? '').toLowerCase();
    const q = locale ? query.toLocaleLowerCase(locale) : query.toLowerCase();
    switch (this.filterMatchMode()) {
      case 'startsWith':
        return s.startsWith(q);
      case 'endsWith':
        return s.endsWith(q);
      case 'equals':
        return s === q;
      case 'notEquals':
        return s !== q;
      case 'contains':
      default:
        return s.includes(q);
    }
  }

  private optionMatchesQuery(opt: unknown, query: string): boolean {
    if (!query) return true;
    if (opt === null || typeof opt !== 'object')
      return this.matchesFilter(opt, query);
    const rec = opt as Record<string, unknown>;
    return this.filterFieldList().some((f) =>
      this.matchesFilter(rec[f], query),
    );
  }

  // The pinned object only counts as "selected" once it actually matches the
  // current value — a stale/irrelevant selectedObject is never injected.
  private readonly selectedObjectEntry = computed<unknown | null>(() => {
    const sel = this.selectedObject();
    if (sel == null) return null;
    return this.getOptionValue(sel) === this.value() ? sel : null;
  });

  private mergeSelected(base: unknown[]): unknown[] {
    const sel = this.selectedObjectEntry();
    if (sel == null) return base;
    const selVal = this.getOptionValue(sel);
    return base.some((o) => this.getOptionValue(o) === selVal)
      ? base
      : [sel, ...base];
  }

  readonly optionsWithSelected = computed<unknown[]>(() =>
    this.mergeSelected(this.options()),
  );

  readonly filteredOptions = computed(() => {
    const opts = this.group() ? this.options() : this.optionsWithSelected();
    const q = this.filterText();
    if (!q) return opts;
    return opts.filter((o) => this.optionMatchesQuery(o, q));
  });

  readonly allLeafOptions = computed<unknown[]>(() => {
    if (!this.group()) return this.optionsWithSelected();
    const groups = this.options() as Record<string, unknown>[];
    const leaves = groups.flatMap(
      (g) => (g[this.optionGroupChildren()] as unknown[]) ?? [],
    );
    return this.mergeSelected(leaves);
  });

  readonly flatItems = computed<FSelectFlatItem[]>(() => {
    const q = this.filterText();
    if (!this.group()) {
      return this.filteredOptions().map(
        (o) => ({ kind: 'option', option: o }) as FSelectFlatItem,
      );
    }
    const groups = this.options() as Record<string, unknown>[];
    const out: FSelectFlatItem[] = [];
    for (const g of groups) {
      const children = (g[this.optionGroupChildren()] as unknown[]) ?? [];
      const filteredChildren = q
        ? children.filter((o) => this.optionMatchesQuery(o, q))
        : children;
      if (!filteredChildren.length) continue;
      out.push({
        kind: 'group',
        label: String(g[this.optionGroupLabel()] ?? ''),
      });
      for (const c of filteredChildren) out.push({ kind: 'option', option: c });
    }
    return out;
  });

  readonly navigableOptions = computed(() =>
    this.flatItems()
      .filter(
        (i): i is { kind: 'option'; option: unknown } => i.kind === 'option',
      )
      .map((i) => i.option),
  );

  readonly activeDescendantId = computed(() => {
    const idx = this._focusedOptionIndex();
    return idx >= 0 ? `${this.listId()}-${idx}` : null;
  });

  optionIndexOf(opt: unknown): number {
    return this.navigableOptions().indexOf(opt);
  }

  optionRowClass(opt: unknown): string {
    const selected = this.getOptionValue(opt) === this.value();
    const focused = this.optionIndexOf(opt) === this._focusedOptionIndex();
    if (selected && !this.checkmark()) {
      return focused
        ? 'bg-(--f-highlight-focus-background) text-(--f-highlight-focus-color)'
        : 'bg-(--f-highlight-background) text-(--f-highlight-color)';
    }
    return focused
      ? 'bg-(--f-content-hover-background) text-(--f-text-color)'
      : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)';
  }

  onOptionMouseEnter(opt: unknown): void {
    this._focusedOptionIndex.set(this.optionIndexOf(opt));
  }

  readonly selectedLabel = computed(() => {
    const v = this.value();
    if (v == null) return '';
    const found = this.allLeafOptions().find(
      (o) => this.getOptionValue(o) === v,
    );
    return found ? this.getOptionLabel(found) : String(v);
  });

  readonly triggerClass = computed(() => {
    const base =
      'w-full flex items-center justify-between f-field text-sm border bg-(--f-form-field-background) text-(--f-form-field-color) focus:outline-none focus-visible:ring-focus transition-all duration-[var(--f-transition-duration)]';
    const showInvalid = this.invalid() && this.touched();
    const stateClass = this.open()
      ? showInvalid
        ? 'border-red-400'
        : 'border-primary'
      : showInvalid
        ? 'border-red-400 hover:border-red-300'
        : 'border-(--f-form-field-border-color) hover:border-(--f-form-field-hover-border-color)';
    const disabledClass = this.isDisabled()
      ? 'opacity-60 cursor-not-allowed'
      : this.readonly()
        ? 'cursor-default'
        : 'cursor-pointer';
    return `${base} ${stateClass} ${disabledClass}`;
  });

  readonly selectedOption = computed(() => {
    const v = this.value();
    if (v == null) return null;
    return (
      this.allLeafOptions().find((o) => this.getOptionValue(o) === v) ?? null
    );
  });

  getOptionLabel(opt: unknown): string {
    if (opt === null || opt === undefined) return '';
    if (typeof opt !== 'object') return String(opt);
    return String((opt as Record<string, unknown>)[this.optionLabel()] ?? '');
  }

  getOptionValue(opt: unknown): unknown {
    if (opt === null || opt === undefined) return opt;
    if (typeof opt !== 'object') return opt;
    return (opt as Record<string, unknown>)[this.optionValue()];
  }

  private readonly _editableOverride = signal<string | null>(null);
  readonly editableText = computed(
    () => this._editableOverride() ?? this.selectedLabel(),
  );

  onEditableInput(text: string): void {
    if (this.readonly()) return;
    this._editableOverride.set(text);
    const match = this.allLeafOptions().find(
      (o) => this.getOptionLabel(o) === text,
    );
    const v = match ? this.getOptionValue(match) : text;
    this._value.set(v);
    this._onChange(v);
    this.onChange.emit(v);
  }

  clear(event: Event): void {
    event.stopPropagation();
    this._editableOverride.set(null);
    this._value.set(null);
    this._onChange(null);
    this._onTouched();
    this.onChange.emit(null);
    this.onClear.emit();
  }

  toggleOpen(): void {
    if (this.isDisabled() || this.loading() || this.readonly()) return;
    if (this.open()) this.closeList();
    else this.openList();
  }

  private openList(): void {
    this._open.set(true);
    this._focusedOptionIndex.set(-1);
    this.onShow.emit();
    if (this.lazy()) this.onLazyLoad.emit({ filter: this.filterText() });
  }

  private closeList(): void {
    this._open.set(false);
    this._focusedOptionIndex.set(-1);
    if (this.resetFilterOnHide()) this._filterText.set('');
    this._onTouched();
    this.onHide.emit();
    this.onBlur.emit();
  }

  selectOption(opt: unknown): void {
    if (this.readonly()) return;
    const v = this.getOptionValue(opt);
    this._editableOverride.set(null);
    this._value.set(v);
    this._onChange(v);
    this._onTouched();
    this.onChange.emit(v);
    this.closeList();
  }

  private focusFirstOrSelected(): void {
    const opts = this.navigableOptions();
    const idx = opts.findIndex((o) => this.getOptionValue(o) === this.value());
    this._focusedOptionIndex.set(idx >= 0 ? idx : opts.length ? 0 : -1);
  }

  private moveFocus(delta: number): void {
    const len = this.navigableOptions().length;
    if (!len) return;
    const cur = this._focusedOptionIndex();
    const next =
      cur < 0
        ? delta > 0
          ? 0
          : len - 1
        : Math.min(len - 1, Math.max(0, cur + delta));
    this._focusedOptionIndex.set(next);
  }

  private _typeaheadStr = '';
  private _typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  private typeahead(char: string): void {
    if (!this.open()) this.openList();
    this._typeaheadStr += char.toLowerCase();
    if (this._typeaheadTimer) clearTimeout(this._typeaheadTimer);
    this._typeaheadTimer = setTimeout(() => {
      this._typeaheadStr = '';
    }, 500);
    const opts = this.navigableOptions();
    if (!opts.length) return;
    const start = this._focusedOptionIndex() + 1;
    const ordered = [...opts.slice(start), ...opts.slice(0, start)];
    const match = ordered.find((o) =>
      this.getOptionLabel(o).toLowerCase().startsWith(this._typeaheadStr),
    );
    if (match) this._focusedOptionIndex.set(opts.indexOf(match));
  }

  onTriggerKeyDown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.loading()) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open()) {
          this.openList();
          this.focusFirstOrSelected();
        } else this.moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open()) {
          this.openList();
          this.focusFirstOrSelected();
        } else this.moveFocus(-1);
        break;
      case 'Home':
        if (this.open()) {
          event.preventDefault();
          this._focusedOptionIndex.set(0);
        }
        break;
      case 'End':
        if (this.open()) {
          event.preventDefault();
          this._focusedOptionIndex.set(this.navigableOptions().length - 1);
        }
        break;
      case 'Enter':
        event.preventDefault();
        if (!this.open()) {
          this.openList();
        } else {
          const opt = this.navigableOptions()[this._focusedOptionIndex()];
          if (opt !== undefined) this.selectOption(opt);
        }
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          event.stopPropagation();
          this.closeList();
        }
        break;
      case 'Tab':
        if (this.open()) this.closeList();
        break;
      default:
        if (
          !this.editable() &&
          event.key.length === 1 &&
          !event.altKey &&
          !event.ctrlKey &&
          !event.metaKey
        ) {
          this.typeahead(event.key);
        }
    }
  }

  writeValue(val: unknown): void {
    this._value.set(val);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this._onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
