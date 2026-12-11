import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormsModule,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { ScrollerComponent } from '../scroller/scroller.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import {
  overlayPlacementStyle,
  overlayPosition,
} from '../shared/overlay-position';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { OverflowTitleDirective } from '../shared/overflow-title.directive';

export type AutoCompleteAppendTo = 'self' | 'body';

export interface AutoCompleteCompleteEvent {
  originalEvent: Event;
  query: string;
}

export interface AutoCompleteSelectEvent {
  originalEvent: Event;
  value: unknown;
}

export interface AutoCompleteLazyLoadEvent {
  originalEvent: Event;
  first: number;
  last: number;
}

interface AutoCompleteRow {
  type: 'group' | 'item';
  item?: unknown;
  groupItem?: unknown;
  groupLabel?: string;
  flatIndex?: number;
}

let nextAutoCompleteId = 0;

@Component({
  selector: 'f-autocomplete',
  imports: [OverflowTitleDirective, UiIconComponent, FormsModule, NgTemplateOutlet, ScrollerComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AutoCompleteComponent),
      multi: true,
    },
  ],
  host: {
    '[class]': 'hostClass()',
    '[style]': 'style()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <div
      #anchor
      class="relative w-full"
      [class.opacity-60]="isDisabled()"
      [class.pointer-events-none]="isDisabled()"
    >
      @if (multiple()) {
        <div class="relative">
          <div
            class="flex flex-wrap items-center gap-1.5 f-field-compact text-sm border bg-(--f-form-field-background) focus-within:ring-focus transition-all duration-[var(--f-transition-duration)] cursor-text"
            [class]="wrapperClass()"
            [class.pr-7]="showClear() || loading()"
            (click)="inputEl.focus()"
          >
            @for (chip of selectedItems(); track $index) {
              <span
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-medium"
              >
                @if (selectedItemTpl()) {
                  <ng-container
                    [ngTemplateOutlet]="selectedItemTpl()"
                    [ngTemplateOutletContext]="{ $implicit: chip }"
                  />
                } @else {
                  {{ getLabel(chip) }}
                }
                <button
                  type="button"
                  aria-label="Remove"
                  class="inline-flex items-center justify-center hover:text-primary-emphasis cursor-pointer"
                  (click)="removeChip($index, $event)"
                >
                  <ui-icon name="times" class="text-[10px]"></ui-icon>
                </button>
              </span>
            }
            <input
              #inputEl
              type="text"
              class="flex-1 min-w-[6rem] text-sm bg-transparent focus:outline-none text-(--f-form-field-color) placeholder:text-(--f-form-field-placeholder-color)"
              [placeholder]="selectedItems().length === 0 ? placeholder() : ''"
              [attr.aria-label]="ariaLabel() || null"
              [attr.disabled]="isDisabled() ? '' : null"
              [disabled]="isDisabled()"
              [(ngModel)]="query"
              (ngModelChange)="onQueryChange($event)"
              (keydown)="onKeyDown($event)"
              (focus)="_handleFocus()"
              (blur)="_handleBlur()"
              role="combobox"
              aria-autocomplete="list"
              aria-haspopup="listbox"
              [attr.aria-expanded]="panelVisible()"
              [attr.aria-controls]="listboxId"
              [attr.aria-activedescendant]="
                activeIndex() >= 0 ? listboxId + '-' + activeIndex() : null
              "
            />
          </div>
          <span class="absolute right-2 top-0 h-full flex items-center gap-1">
            @if (loading()) {
              <ui-icon
                [name]="loadingIcon()"
                [spin]="true"
                class="text-xs text-(--f-form-field-placeholder-color)"
              ></ui-icon>
            } @else if (showClear() && selectedItems().length && !isDisabled()) {
              <ui-icon
                name="x"
                class="text-xs text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) cursor-pointer"
                (click)="clear($event)"
              ></ui-icon>
            }
          </span>
        </div>
      } @else {
        <div class="relative">
          <input
            #singleInputEl
            type="text"
            class="w-full f-field text-sm border bg-(--f-form-field-background) focus:outline-none focus-visible:ring-focus transition-all duration-[var(--f-transition-duration)] truncate"
            [class]="inputClass()"
            [class.pr-8!]="dropdown() || showClear() || loading()"
            [class.pr-12!]="dropdown() && showClear() && !!query"
            [placeholder]="placeholder()"
            [attr.aria-label]="ariaLabel() || null"
            [attr.disabled]="isDisabled() ? '' : null"
            [disabled]="isDisabled()"
            [(ngModel)]="query"
            (ngModelChange)="onQueryChange($event)"
            (keydown)="onKeyDown($event)"
            (focus)="_handleFocus()"
            (blur)="_handleBlur()"
            role="combobox"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            [attr.aria-expanded]="panelVisible()"
            [attr.aria-controls]="listboxId"
            [attr.aria-activedescendant]="
              activeIndex() >= 0 ? listboxId + '-' + activeIndex() : null
            "
          />
          <span
            class="absolute right-0 top-0 h-full flex items-center gap-1 pr-3"
          >
            @if (loading()) {
              <ui-icon
                [name]="loadingIcon()"
                [spin]="true"
                class="text-xs text-(--f-form-field-placeholder-color)"
              ></ui-icon>
            } @else {
              @if (showClear() && query && !isDisabled()) {
                <ui-icon
                  name="x"
                  class="text-xs text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) cursor-pointer"
                  (click)="clear($event)"
                ></ui-icon>
              }
              @if (dropdown()) {
                <button
                  type="button"
                  tabindex="-1"
                  aria-hidden="true"
                  class="inline-flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer focus:outline-none text-(--f-form-field-placeholder-color) hover:text-(--f-text-color)"
                  (mousedown)="$event.preventDefault()"
                  (click)="onDropdownButtonClick($event)"
                >
                  <ui-icon
                    name="chevron-down"
                    class="text-xs transition-transform duration-[var(--f-transition-duration)]"
                    [class.rotate-180]="panelVisible()"
                  ></ui-icon>
                </button>
              }
            }
          </span>
        </div>
      }

      @if (panelVisible()) {
        <div #panel [class]="panelClass()" [style]="panelStyle()">
          @if (headerTpl()) {
            <div class="p-2 border-b border-(--f-content-border-color)">
              <ng-container [ngTemplateOutlet]="headerTpl()" />
            </div>
          }

          @if (loading()) {
            <div class="px-3 py-6 flex flex-col items-center gap-2">
              @if (loaderTpl()) {
                <ng-container [ngTemplateOutlet]="loaderTpl()" />
              } @else {
                <ui-icon
                  [name]="loadingIcon()"
                  [spin]="true"
                  class="text-lg text-(--f-text-muted-color)"
                ></ui-icon>
              }
            </div>
          } @else if (flatSuggestions().length === 0) {
            <div
              class="px-3 py-6 flex flex-col items-center gap-2 text-(--f-text-muted-color)"
            >
              @if (emptyTpl()) {
                <ng-container [ngTemplateOutlet]="emptyTpl()" />
              } @else {
                <ui-icon name="inbox" class="text-xl"></ui-icon>
                <span class="text-sm">{{ emptyMessage() }}</span>
              }
            </div>
          } @else if (virtualScroll() && !group()) {
            <f-scroller
              [items]="flatSuggestions()"
              [itemSize]="virtualScrollItemSize()"
              [scrollHeight]="scrollHeight()"
            >
              <ng-template let-item let-i="index">
                <div
                  [id]="listboxId + '-' + i"
                  role="option"
                  [attr.aria-selected]="i === activeIndex()"
                  class="px-3 py-2 text-sm cursor-pointer flex items-center gap-2 transition-colors"
                  [class]="
                    i === activeIndex()
                      ? 'bg-(--f-highlight-background) text-(--f-highlight-color)'
                      : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)'
                  "
                  (mousedown)="selectItem($event, item)"
                >
                  @if (itemTpl()) {
                    <ng-container
                      [ngTemplateOutlet]="itemTpl()"
                      [ngTemplateOutletContext]="{ $implicit: item, index: i }"
                    />
                  } @else {
                    <span fOverflowTitle class="flex-1 truncate">{{ getLabel(item) }}</span>
                  }
                </div>
              </ng-template>
            </f-scroller>
          } @else {
            <ul
              [id]="listboxId"
              class="flex-1 min-h-0 max-h-64 overflow-auto py-1"
              [style.max-height]="scrollHeight()"
              role="listbox"
              [attr.aria-multiselectable]="multiple()"
              (scroll)="onListScroll($event)"
            >
              @for (row of rows(); track $index) {
                @if (row.type === 'group') {
                  <li
                    class="px-3 py-1.5 text-xs font-semibold text-(--f-text-muted-color) uppercase tracking-wide"
                  >
                    @if (groupTpl()) {
                      <ng-container
                        [ngTemplateOutlet]="groupTpl()"
                        [ngTemplateOutletContext]="{ $implicit: row.groupItem }"
                      />
                    } @else {
                      {{ row.groupLabel }}
                    }
                  </li>
                } @else {
                  <li
                    [id]="listboxId + '-' + row.flatIndex"
                    role="option"
                    [attr.aria-selected]="row.flatIndex === activeIndex()"
                    class="px-3 py-2 text-sm cursor-pointer flex items-center gap-2 transition-colors"
                    [class]="
                      row.flatIndex === activeIndex()
                        ? 'bg-(--f-highlight-background) text-(--f-highlight-color)'
                        : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)'
                    "
                    (mousedown)="selectItem($event, row.item)"
                  >
                    @if (itemTpl()) {
                      <ng-container
                        [ngTemplateOutlet]="itemTpl()"
                        [ngTemplateOutletContext]="{
                          $implicit: row.item,
                          index: row.flatIndex,
                        }"
                      />
                    } @else {
                      <span fOverflowTitle class="flex-1 truncate">{{
                        getLabel(row.item)
                      }}</span>
                    }
                  </li>
                }
              }
            </ul>
          }

          @if (footerTpl()) {
            <div class="p-2 border-t border-(--f-content-border-color)">
              <ng-container [ngTemplateOutlet]="footerTpl()" />
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class AutoCompleteComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef);
  private readonly _id = `f-autocomplete-${nextAutoCompleteId++}`;
  readonly listboxId = `${this._id}-list`;

  private readonly anchorRef = viewChild<ElementRef<HTMLElement>>('anchor');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly singleInputRef =
    viewChild<ElementRef<HTMLInputElement>>('singleInputEl');
  private readonly _placement = overlayPosition({
    active: () => this.panelVisible() && this.appendTo() === 'body',
    anchor: () => this.anchorRef()?.nativeElement,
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

  private openPanel(): void {
    this._open.set(true);
  }

  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this._el.nativeElement.contains(e.target)) {
      this._open.set(false);
    }
  }

  readonly suggestions = input<unknown[]>([]);
  readonly field = input<string>('label');
  readonly placeholder = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this._debounce);
      clearTimeout(this._blurTimer);
    });
  }

  readonly dropdown = input(false, { transform: booleanAttribute });
  readonly forceSelection = input(false, { transform: booleanAttribute });
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly completeOnFocus = input(false, { transform: booleanAttribute });
  readonly freeText = input(false, { transform: booleanAttribute });
  readonly filterLocally = input(false, { transform: booleanAttribute });
  readonly delay = input(300, { transform: numberAttribute });
  readonly minLength = input(1, { transform: numberAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(true);
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingIcon = input<string>('loader-circle');
  readonly emptyMessage = input<string>('No results found');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly appendTo = input<AutoCompleteAppendTo>('body');

  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly virtualScrollItemSize = input(38, { transform: numberAttribute });
  readonly scrollHeight = input<string>('14rem');
  readonly lazy = input(false, { transform: booleanAttribute });

  readonly group = input(false, { transform: booleanAttribute });
  readonly optionGroupLabel = input<string>('label');
  readonly optionGroupChildren = input<string>('items');

  readonly hostClass = computed(
    () => `relative block w-full ${this.styleClass()}`,
  );

  readonly completeMethod = output<AutoCompleteCompleteEvent>();
  readonly onSelect = output<AutoCompleteSelectEvent>();
  readonly onUnselect = output<{ originalEvent: Event; value: unknown }>();
  readonly onDropdownClick = output<MouseEvent>();
  readonly onClear = output<void>();
  readonly focusEvent = output<void>();
  readonly blurEvent = output<void>();
  readonly onChange = output<unknown>();
  readonly onLazyLoad = output<AutoCompleteLazyLoadEvent>();

  query = '';
  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();
  private readonly _activeIndex = signal(-1);
  readonly activeIndex = this._activeIndex.asReadonly();
  private readonly _selectedItems = signal<unknown[]>([]);
  readonly selectedItems = this._selectedItems.asReadonly();
  private _value = signal<unknown>(null);
  private readonly _filterQuery = signal('');

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};
  private _debounce?: ReturnType<typeof setTimeout>;
  private _blurTimer?: ReturnType<typeof setTimeout>;

  readonly itemRef = contentChild<TemplateRef<unknown>>('item');
  readonly groupRef = contentChild<TemplateRef<unknown>>('group');
  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly selectedItemRef = contentChild<TemplateRef<unknown>>('selectedItem');
  readonly loaderRef = contentChild<TemplateRef<unknown>>('loader');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly itemTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.itemRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'item')?.templateRef ??
      null,
  );
  readonly groupTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.groupRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'group')?.templateRef ??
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
  readonly selectedItemTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.selectedItemRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'selectedItem')
        ?.templateRef ??
      null,
  );
  readonly loaderTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.loaderRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'loader')?.templateRef ??
      null,
  );

  readonly filteredSuggestions = computed<unknown[]>(() => {
    const list = (this.suggestions() ?? []) as unknown[];
    const q = this._filterQuery().trim().toLowerCase();
    if (!this.filterLocally() || !q) return list;
    const matches = (item: unknown) =>
      this.getLabel(item).toLowerCase().includes(q);
    if (!this.group()) return list.filter(matches);
    const key = this.optionGroupChildren();
    return (list as Record<string, unknown>[])
      .map((g) => ({
        ...g,
        [key]: ((g[key] as unknown[]) ?? []).filter(matches),
      }))
      .filter((g) => (g[key] as unknown[]).length > 0);
  });

  readonly flatSuggestions = computed<unknown[]>(() => {
    const list = this.filteredSuggestions();
    if (!this.group()) return list;
    const groups = list as Record<string, unknown>[];
    return groups.flatMap(
      (g) => (g[this.optionGroupChildren()] as unknown[]) ?? [],
    );
  });

  readonly rows = computed<AutoCompleteRow[]>(() => {
    if (!this.group()) {
      return this.filteredSuggestions().map((item, i) => ({
        type: 'item' as const,
        item,
        flatIndex: i,
      }));
    }
    const groups = this.filteredSuggestions() as Record<string, unknown>[];
    const rows: AutoCompleteRow[] = [];
    let flatIndex = 0;
    for (const g of groups) {
      rows.push({
        type: 'group',
        groupItem: g,
        groupLabel: String(g[this.optionGroupLabel()] ?? ''),
      });
      const children = (g[this.optionGroupChildren()] as unknown[]) ?? [];
      for (const item of children) {
        rows.push({ type: 'item', item, flatIndex: flatIndex++ });
      }
    }
    return rows;
  });

  readonly panelVisible = computed(
    () =>
      this.open() &&
      !(
        this.freeText() &&
        !this.loading() &&
        this.flatSuggestions().length === 0
      ),
  );

  readonly inputClass = computed(() => {
    const focused = this.open();
    const base =
      'border bg-(--f-form-field-background) text-(--f-form-field-color) placeholder:text-(--f-form-field-placeholder-color)';
    const showInvalid = this.invalid() && this.touched();
    const focus = showInvalid
      ? 'border-red-400'
      : focused
        ? 'border-primary'
        : 'border-(--f-form-field-border-color) hover:border-(--f-form-field-hover-border-color)';
    return `${base} ${focus}`;
  });

  onDropdownButtonClick(e: MouseEvent): void {
    this.onDropdownClick.emit(e);
    const wasOpen = this.panelVisible();
    const inputEl = this.singleInputRef()?.nativeElement;
    if (inputEl && document.activeElement !== inputEl) inputEl.focus();
    if (wasOpen) {
      this._open.set(false);
      return;
    }
    this._filterQuery.set('');
    this.completeMethod.emit({ originalEvent: e, query: this.query });
    this.openPanel();
    this._activeIndex.set(-1);
  }

  readonly wrapperClass = computed(() => {
    const focused = this.open();
    return focused
      ? 'border-primary'
      : 'border-(--f-form-field-border-color) hover:border-(--f-form-field-hover-border-color)';
  });

  getLabel(item: unknown): string {
    if (item == null || item === '') return '';
    if (typeof item !== 'object') return String(item);
    return String((item as Record<string, unknown>)[this.field()] ?? item);
  }

  onQueryChange(q: string): void {
    this.query = q;
    this._filterQuery.set(q);
    if (this.freeText() && !this.multiple()) {
      this._value.set(q);
      this._onChange(q);
      this.onChange.emit(q);
    }
    clearTimeout(this._debounce);
    if (q.length < this.minLength()) {
      this._open.set(false);
      return;
    }
    this._debounce = setTimeout(() => {
      this.completeMethod.emit({ originalEvent: new Event('input'), query: q });
      this.openPanel();
      this._activeIndex.set(-1);
    }, this.delay());
  }

  _handleFocus(): void {
    this.focusEvent.emit();
    this._filterQuery.set('');
    if (this.completeOnFocus() && this.query.length >= this.minLength()) {
      this.completeMethod.emit({
        originalEvent: new Event('focus'),
        query: this.query,
      });
      this.openPanel();
    }
  }

  _handleBlur(): void {
    this.blurEvent.emit();
    clearTimeout(this._blurTimer);
    this._blurTimer = setTimeout(() => {
      if (this.forceSelection() && this.flatSuggestions().length === 0) {
        this.query = '';
      }
      this._open.set(false);
      this._onTouched();
    }, 150);
  }

  onKeyDown(e: KeyboardEvent): void {
    const len = this.flatSuggestions().length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._activeIndex.update((i) => Math.min(i + 1, len - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._activeIndex.update((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const idx = this.activeIndex();
      if (idx >= 0 && idx < len) this.selectItem(e, this.flatSuggestions()[idx]);
    } else if (e.key === 'Escape') {
      this._open.set(false);
    } else if (
      e.key === 'Backspace' &&
      this.multiple() &&
      this.query === '' &&
      this.selectedItems().length
    ) {
      this.removeChip(this.selectedItems().length - 1, e);
    }
  }

  onListScroll(e: Event): void {
    if (!this.lazy()) return;
    const el = e.target as HTMLElement;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 40) {
      this.onLazyLoad.emit({
        originalEvent: e,
        first: 0,
        last: this.flatSuggestions().length,
      });
    }
  }

  selectItem(e: Event, item: unknown): void {
    e.preventDefault();
    if (this.multiple()) {
      this._selectedItems.update((arr) => [...arr, item]);
      this.query = '';
      const val = this.selectedItems();
      this._onChange(val);
      this.onSelect.emit({ originalEvent: e, value: item });
      this.onChange.emit(val);
    } else {
      this.query = this.getLabel(item);
      this._value.set(item);
      this._onChange(item);
      this.onSelect.emit({ originalEvent: e, value: item });
      this.onChange.emit(item);
    }
    this._open.set(false);
    this._activeIndex.set(-1);
  }

  removeChip(idx: number, e: Event): void {
    const removed = this.selectedItems()[idx];
    this._selectedItems.update((arr) => arr.filter((_, i) => i !== idx));
    this.onUnselect.emit({ originalEvent: e, value: removed });
    this._onChange(this.selectedItems());
  }

  clear(e: Event): void {
    e.stopPropagation();
    if (this.multiple()) {
      this._selectedItems.set([]);
      this._onChange([]);
    } else {
      this.query = '';
      const empty = this.freeText() ? '' : null;
      this._value.set(empty);
      this._onChange(empty);
    }
    this.onClear.emit();
  }

  writeValue(val: unknown): void {
    if (this.multiple()) {
      this._selectedItems.set(Array.isArray(val) ? val : []);
    } else {
      this._value.set(val);
      this.query = this.getLabel(val);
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
