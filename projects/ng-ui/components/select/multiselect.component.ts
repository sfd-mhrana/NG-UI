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

export type FMultiSelectFilterMatchMode =
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'equals'
  | 'notEquals';
export type FMultiSelectDisplay = 'comma' | 'chip';
export type FMultiSelectAppendTo = 'self' | 'body';

type FMultiSelectFlatItem =
  | { kind: 'option'; option: unknown }
  | { kind: 'group'; label: string };

@Component({
  selector: 'f-multiselect',
  imports: [OverflowTitleDirective, UiIconComponent, NgTemplateOutlet, ScrollerComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MultiSelectComponent),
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
        tabindex="0"
        [id]="inputId()"
        [attr.aria-disabled]="isDisabled() || loading() ? true : null"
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
        @if (selectedLabels().length) {
          @if (display() === 'comma') {
            <span fOverflowTitle
              class="flex-1 min-w-0 truncate text-sm text-(--f-form-field-color)"
              >{{ commaLabel() }}</span
            >
          } @else if (selectedLabels().length > maxSelectedLabels()) {
            <span fOverflowTitle
              class="flex-1 min-w-0 truncate text-sm text-(--f-form-field-color)"
              >{{ selectedLabels().length }} items selected</span
            >
          } @else {
            <div class="flex flex-wrap items-center gap-1 flex-1 min-w-0">
              @for (opt of selectedOptions(); track getOptionValue(opt)) {
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary rounded-md text-xs font-medium shrink-0"
                >
                  @if (selectedItemTpl()) {
                    <ng-container
                      [ngTemplateOutlet]="selectedItemTpl()"
                      [ngTemplateOutletContext]="{ $implicit: opt }"
                    />
                  } @else {
                    {{ getOptionLabel(opt) }}
                  }
                  @if (!isDisabled() && !readonly()) {
                    <button
                      type="button"
                      aria-label="Remove"
                      class="inline-flex items-center justify-center hover:opacity-70 cursor-pointer"
                      (click)="removeOption($event, opt)"
                    >
                      <ui-icon name="times" class="text-[10px]"></ui-icon>
                    </button>
                  }
                </span>
              }
            </div>
          }
        } @else {
          <span class="text-(--f-form-field-placeholder-color) text-sm">{{
            placeholder()
          }}</span>
        }
        <span class="flex items-center gap-1 shrink-0 ml-auto">
          @if (showClear() && values().length && !isDisabled() && !readonly()) {
            <ui-icon
              [name]="clearIcon()"
              class="text-xs text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) shrink-0"
              (click)="clearAll($event)"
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
      </div>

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
          @if (showToggleAll() && filteredOptions().length) {
            <button
              type="button"
              class="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 border-b border-(--f-content-border-color) text-(--f-text-color) hover:bg-(--f-content-hover-background) transition-colors cursor-pointer"
              (click)="toggleAll($event)"
            >
              <div
                class="w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors"
                [class]="
                  allFilteredSelected()
                    ? 'bg-primary border-primary'
                    : 'border-(--f-form-field-border-color) bg-(--f-form-field-background)'
                "
              >
                @if (allFilteredSelected()) {
                  <ui-icon
                    name="check"
                    class="text-[9px] text-primary-contrast"
                  ></ui-icon>
                }
              </div>
              <span fOverflowTitle class="flex-1 truncate font-medium">Select All</span>
            </button>
          }
          <div
            data-multiselect-list
            [id]="listId()"
            role="listbox"
            [attr.aria-multiselectable]="true"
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
          [attr.aria-selected]="isSelected(item.option)"
          [disabled]="isOptionDisabled(item.option)"
          class="h-full w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 transition-colors"
          [class]="optionRowClass(item.option)"
          (click)="toggleOption($event, item.option)"
          (mouseenter)="onOptionMouseEnter(item.option)"
        >
          <div
            class="w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors"
            [class]="
              isSelected(item.option)
                ? 'bg-primary border-primary'
                : 'border-(--f-form-field-border-color) bg-(--f-form-field-background)'
            "
          >
            @if (isSelected(item.option)) {
              <ui-icon
                name="check"
                class="text-[9px] text-primary-contrast"
              ></ui-icon>
            }
          </div>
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
export class MultiSelectComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef);

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
    afterNextRender(() => {
      if (!this.autofocus()) return;
      this._triggerRef()?.nativeElement.focus();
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

  private readonly _triggerRef =
    viewChild<ElementRef<HTMLDivElement>>('trigger');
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

  readonly triggerClass = computed(() => {
    const base =
      'w-full flex items-center gap-2 f-field-compact text-sm border bg-(--f-form-field-background) focus:outline-none focus-visible:ring-focus transition-all duration-[var(--f-transition-duration)]';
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

  readonly options = input<unknown[]>([]);
  readonly optionLabel = input<string>('label');
  readonly optionValue = input<string>('value');
  readonly placeholder = input<string>('Select');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string>('');
  readonly filterMatchMode = input<FMultiSelectFilterMatchMode>('contains');
  readonly filterLocale = input<string>('');
  readonly filterPlaceholder = input<string>('Search...');
  readonly resetFilterOnHide = input(false, { transform: booleanAttribute });
  readonly autofocusFilter = input(true, { transform: booleanAttribute });
  readonly emptyMessage = input<string>('No options');
  readonly emptyFilterMessage = input<string>('No results found');
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly optionDisabled = input<string>('');
  readonly display = input<FMultiSelectDisplay>('comma');
  readonly maxSelectedLabels = input<number>(3);
  readonly selectionLimit = input<number | null>(null);
  readonly showToggleAll = input(true, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly appendTo = input<FMultiSelectAppendTo>('body');
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingIcon = input<string>('loader-circle');
  readonly dropdownIcon = input<string>('chevron-down');
  readonly clearIcon = input<string>('x');
  readonly group = input(false, { transform: booleanAttribute });
  readonly optionGroupLabel = input<string>('label');
  readonly optionGroupChildren = input<string>('items');
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input<number>(36);
  readonly lazy = input(false, { transform: booleanAttribute });
  /**
   * Full option objects for the currently selected `values()`, supplied by the
   * consumer. Pinned into the option pool (deduped by `optionValue`) whenever a
   * lazy-loaded or filtered `options()` page doesn't contain one of them, so
   * chips/labels always resolve correctly on edit forms.
   */
  readonly selectedObjects = input<unknown[]>([]);

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  readonly onBlur = output<void>();
  readonly onFocus = output<FocusEvent>();
  readonly onChange = output<unknown[]>();
  readonly onFilter = output<{ filter: string }>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onClear = output<void>();
  readonly onLazyLoad = output<{ filter: string }>();
  readonly onSelectAllChange = output<boolean>();

  private readonly _values = signal<unknown[]>([]);
  readonly values = this._values.asReadonly();
  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();
  private readonly _filterText = signal('');
  readonly filterText = this._filterText.asReadonly();
  private readonly _focusedOptionIndex = signal(-1);
  readonly focusedOptionIndex = this._focusedOptionIndex.asReadonly();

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

  private _onChange: (v: unknown[]) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly listId = computed(() => `${this.inputId() || 'f-multiselect'}-list`);

  readonly setFilterFn = (v: string) => this.setFilter(v);

  setFilter(v: string): void {
    this._filterText.set(v);
    this._focusedOptionIndex.set(-1);
    this.onFilter.emit({ filter: v });
    if (this.lazy()) this.onLazyLoad.emit({ filter: v });
  }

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

  // Only the selectedObjects entries that actually match a currently selected
  // value are pinned — anything stale/irrelevant is ignored.
  private readonly selectedObjectEntries = computed<unknown[]>(() => {
    const vals = this.values();
    return this.selectedObjects().filter((o) =>
      vals.includes(this.getOptionValue(o)),
    );
  });

  private mergeSelected(base: unknown[]): unknown[] {
    const extras = this.selectedObjectEntries().filter(
      (sel) =>
        !base.some((o) => this.getOptionValue(o) === this.getOptionValue(sel)),
    );
    return extras.length ? [...extras, ...base] : base;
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

  readonly flatItems = computed<FMultiSelectFlatItem[]>(() => {
    const q = this.filterText();
    if (!this.group()) {
      return this.filteredOptions().map(
        (o) => ({ kind: 'option', option: o }) as FMultiSelectFlatItem,
      );
    }
    const groups = this.options() as Record<string, unknown>[];
    const out: FMultiSelectFlatItem[] = [];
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
    if (this.isOptionDisabled(opt)) return 'opacity-50 cursor-not-allowed';
    const focused = this.optionIndexOf(opt) === this._focusedOptionIndex();
    return focused
      ? 'bg-(--f-content-hover-background) text-(--f-text-color) cursor-pointer'
      : 'text-(--f-text-color) hover:bg-(--f-content-hover-background) cursor-pointer';
  }

  onOptionMouseEnter(opt: unknown): void {
    this._focusedOptionIndex.set(this.optionIndexOf(opt));
  }

  readonly selectedOptions = computed(() => {
    const vals = this.values();
    return this.allLeafOptions().filter((o) =>
      vals.includes(this.getOptionValue(o)),
    );
  });

  readonly selectedLabels = computed(() =>
    this.selectedOptions().map((o) => this.getOptionLabel(o)),
  );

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

  isSelected(opt: unknown): boolean {
    return this.values().includes(this.getOptionValue(opt));
  }

  isOptionDisabled(opt: unknown): boolean {
    const field = this.optionDisabled();
    if (!field || opt === null || typeof opt !== 'object') return false;
    return !!(opt as Record<string, unknown>)[field];
  }

  readonly commaLabel = computed(() => this.selectedLabels().join(', '));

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

  toggleOption(e: Event, opt: unknown): void {
    e.stopPropagation();
    if (this.readonly() || this.isOptionDisabled(opt)) return;
    const v = this.getOptionValue(opt);
    const cur = this.values();
    const selecting = !cur.includes(v);
    const limit = this.selectionLimit();
    if (selecting && limit != null && cur.length >= limit) return;
    const next = selecting ? [...cur, v] : cur.filter((x) => x !== v);
    this._values.set(next);
    this._onChange(next);
    this.onChange.emit(next);
  }

  clearAll(e: Event): void {
    e.stopPropagation();
    if (this.readonly()) return;
    this._values.set([]);
    this._onChange([]);
    this._onTouched();
    this.onChange.emit([]);
    this.onClear.emit();
  }

  readonly allFilteredSelected = computed(() => {
    const selectable = this.filteredOptions().filter(
      (o) => !this.isOptionDisabled(o),
    );
    return selectable.length > 0 && selectable.every((o) => this.isSelected(o));
  });

  toggleAll(e: Event): void {
    e.stopPropagation();
    if (this.readonly()) return;
    const selectable = this.filteredOptions().filter(
      (o) => !this.isOptionDisabled(o),
    );
    const selectableValues = selectable.map((o) => this.getOptionValue(o));
    const cur = this.values();
    const selectingAll = !this.allFilteredSelected();
    const next = selectingAll
      ? [...cur, ...selectableValues.filter((v) => !cur.includes(v))]
      : cur.filter((v) => !selectableValues.includes(v));
    const limited =
      this.selectionLimit() != null
        ? next.slice(0, this.selectionLimit()!)
        : next;
    this._values.set(limited);
    this._onChange(limited);
    this.onChange.emit(limited);
    this.onSelectAllChange.emit(selectingAll);
  }

  removeOption(e: Event, opt: unknown): void {
    e.stopPropagation();
    this.toggleOption(e, opt);
  }

  private focusFirst(): void {
    this._focusedOptionIndex.set(this.navigableOptions().length ? 0 : -1);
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
          this.focusFirst();
        } else this.moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open()) {
          this.openList();
          this.focusFirst();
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
      case ' ':
      case 'Enter':
        event.preventDefault();
        if (!this.open()) {
          this.openList();
        } else {
          const opt = this.navigableOptions()[this._focusedOptionIndex()];
          if (opt !== undefined) this.toggleOption(event, opt);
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
          event.key.length === 1 &&
          !event.altKey &&
          !event.ctrlKey &&
          !event.metaKey
        ) {
          this.typeahead(event.key);
        }
    }
  }

  writeValue(v: unknown[]): void {
    this._values.set(Array.isArray(v) ? v : []);
  }
  registerOnChange(fn: (v: unknown[]) => void): void {
    this._onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
