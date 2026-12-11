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
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import {
  overlayPlacementStyle,
  overlayPosition,
} from '../shared/overlay-position';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { OverflowTitleDirective } from '../shared/overflow-title.directive';

export type CascadeSelectAppendTo = 'self' | 'body';

interface CascadeOption {
  [key: string]: unknown;
}

@Component({
  selector: 'f-cascadeselect',
  imports: [OverflowTitleDirective, UiIconComponent, NgTemplateOutlet],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CascadeSelectComponent),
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
        role="combobox"
        aria-haspopup="tree"
        [attr.aria-expanded]="open()"
        [attr.aria-disabled]="isDisabled() || null"
        [class]="triggerClass()"
        [disabled]="isDisabled() || loading()"
        (click)="toggleOpen()"
        (keydown)="onKeyDown($event)"
      >
        @if (valueTpl()) {
          <span fOverflowTitle class="flex-1 min-w-0 truncate text-left text-sm">
            <ng-container
              [ngTemplateOutlet]="valueTpl()"
              [ngTemplateOutletContext]="{
                $implicit: value(),
                placeholder: placeholder(),
              }"
            />
          </span>
        } @else {
          <span fOverflowTitle
            class="flex-1 min-w-0 truncate text-left text-sm"
            [class.text-(--f-form-field-placeholder-color)]="
              !selectedPath().length
            "
          >
            {{
              selectedPath().length ? selectedPath().join(' / ') : placeholder()
            }}
          </span>
        }
        <span class="flex items-center gap-1 shrink-0">
          @if (
            showClear() && selectedPath().length && !isDisabled() && !loading()
          ) {
            <ui-icon
              name="x"
              class="text-xs text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) shrink-0"
              (click)="clear($event)"
            ></ui-icon>
          }
          @if (loading()) {
            <ui-icon
              name="loader-circle"
              [spin]="true"
              class="text-xs text-(--f-form-field-placeholder-color) shrink-0"
            ></ui-icon>
          } @else {
            <ui-icon
              [name]="dropdownIcon()"
              class="text-xs text-(--f-form-field-placeholder-color) shrink-0 transition-transform duration-[var(--f-transition-duration)]"
              [class.rotate-180]="open()"
            ></ui-icon>
          }
        </span>
      </button>

      @if (open()) {
        <div #panel [class]="panelClass()" [style]="panelStyle()" role="tree">
          @if (levels()[0].length) {
            @for (level of levels(); track $index) {
              <ul
                class="max-h-64 overflow-auto py-1 min-w-[10rem] border-r border-(--f-content-border-color) last:border-r-0"
                role="group"
              >
                @for (opt of level; track getLabel(opt)) {
                  <li
                    role="treeitem"
                    [attr.aria-level]="$index + 1"
                    [attr.aria-expanded]="
                      getChildren(opt, $index).length
                        ? isActive(opt, $index)
                        : null
                    "
                    [attr.aria-selected]="
                      getChildren(opt, $index).length
                        ? null
                        : isSelectedOption(opt)
                    "
                  >
                    <button
                      type="button"
                      class="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-left transition-colors cursor-pointer"
                      [class]="
                        isActive(opt, $index)
                          ? 'bg-(--f-highlight-background) text-(--f-highlight-color)'
                          : 'text-(--f-text-color) hover:bg-(--f-content-hover-background)'
                      "
                      (click)="onOptionClick(opt, $index)"
                      (mouseenter)="onOptionHover(opt, $index)"
                    >
                      <span fOverflowTitle class="truncate">
                        @if (getChildren(opt, $index).length && groupTpl()) {
                          <ng-container
                            [ngTemplateOutlet]="groupTpl()"
                            [ngTemplateOutletContext]="{
                              $implicit: opt,
                              level: $index,
                            }"
                          />
                        } @else if (optionTpl()) {
                          <ng-container
                            [ngTemplateOutlet]="optionTpl()"
                            [ngTemplateOutletContext]="{
                              $implicit: opt,
                              level: $index,
                            }"
                          />
                        } @else {
                          {{ getLabel(opt) }}
                        }
                      </span>
                      @if (getChildren(opt, $index).length) {
                        <ui-icon
                          name="chevron-right"
                          class="text-[10px] text-(--f-text-muted-color) shrink-0"
                        ></ui-icon>
                      }
                    </button>
                  </li>
                }
              </ul>
            }
          } @else {
            <div class="w-full min-w-[10rem]">
              @if (emptyTpl()) {
                <ng-container [ngTemplateOutlet]="emptyTpl()" />
              } @else {
                <div class="py-6 px-4 flex flex-col items-center gap-2">
                  <ui-icon
                    name="inbox"
                    class="text-2xl text-(--f-text-muted-color)"
                  ></ui-icon>
                  <span class="text-sm text-(--f-text-muted-color)">{{
                    emptyMessage()
                  }}</span>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class CascadeSelectComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef);


  readonly options = input<CascadeOption[]>([]);
  readonly optionLabel = input<string>('label');
  readonly optionValue = input<string>('value');
  readonly optionChildren = input<string>('children');
  readonly optionGroupChildren = input<string[]>([]);
  readonly placeholder = input<string>('Select');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(true);
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly dropdownIcon = input<string>('chevron-down');
  readonly emptyMessage = input<string>('No options');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly appendTo = input<CascadeSelectAppendTo>('body');

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  private readonly triggerRef = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly _placement = overlayPosition({
    active: () => this.open() && this.appendTo() === 'body',
    anchor: () => this.triggerRef()?.nativeElement,
    panel: () => this.panelRef()?.nativeElement,
  });

  readonly panelClass = computed(() => {
    const position = this.appendTo() === 'body' ? 'fixed' : 'absolute mt-1';
    return `${position} z-50 flex bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay overflow-hidden`;
  });

  readonly panelStyle = computed<Record<string, string>>(() =>
    this.appendTo() === 'body' ? overlayPlacementStyle(this._placement()) : {},
  );

  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();
  private readonly _activePath = signal<CascadeOption[]>([]);
  readonly activePath = this._activePath.asReadonly();
  private readonly _focusedPath = signal<CascadeOption[]>([]);
  readonly focusedPath = this._focusedPath.asReadonly();
  private readonly _value = signal<unknown>(null);
  readonly value = this._value.asReadonly();
  private readonly _selectedPath = signal<string[]>([]);
  readonly selectedPath = this._selectedPath.asReadonly();
  private readonly _selectedOptionPath = signal<CascadeOption[]>([]);
  readonly selectedOptionPath = this._selectedOptionPath.asReadonly();

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly valueRef = contentChild<TemplateRef<unknown>>('value');
  readonly optionRef = contentChild<TemplateRef<unknown>>('option');
  readonly groupRef = contentChild<TemplateRef<unknown>>('group');
  readonly emptyRef = contentChild<TemplateRef<unknown>>('empty');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly valueTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.valueRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'value')?.templateRef ??
      null,
  );
  readonly optionTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.optionRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'option')?.templateRef ??
      null,
  );
  readonly groupTpl = computed<TemplateRef<unknown> | null>(
    () =>
      this.groupRef() ??
      this.fTemplates().find((t) => t.fTemplate() === 'group')?.templateRef ??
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
    const disabledClass =
      this.isDisabled() || this.loading()
        ? 'opacity-60 cursor-not-allowed'
        : 'cursor-pointer';
    return `${base} ${stateClass} ${disabledClass}`;
  });

  readonly levels = computed<CascadeOption[][]>(() => {
    const cols: CascadeOption[][] = [this.options()];
    this.activePath().forEach((opt, i) => {
      const children = this.getChildren(opt, i);
      if (children.length) cols.push(children);
    });
    return cols;
  });

  getLabel(opt: CascadeOption): string {
    return String(opt[this.optionLabel()] ?? '');
  }
  getValue(opt: CascadeOption): unknown {
    return opt[this.optionValue()];
  }
  private childrenField(level: number): string {
    return this.optionGroupChildren()[level] ?? this.optionChildren();
  }
  getChildren(opt: CascadeOption, level: number): CascadeOption[] {
    return (opt[this.childrenField(level)] as CascadeOption[]) ?? [];
  }

  isActive(opt: CascadeOption, level: number): boolean {
    return this._activePath()[level] === opt;
  }

  isSelectedOption(opt: CascadeOption): boolean {
    const path = this._selectedOptionPath();
    return path.length > 0 && path[path.length - 1] === opt;
  }

  toggleOpen(): void {
    if (this.isDisabled() || this.loading()) return;
    this.open() ? this.closePanel() : this.openPanel();
  }

  private openPanel(): void {
    this._open.set(true);
    const sel = this._selectedOptionPath();
    if (sel.length) {
      this._activePath.set(sel.slice(0, -1));
      this._focusedPath.set(sel);
    } else {
      this._activePath.set([]);
      this._focusedPath.set([]);
    }
  }

  private closePanel(): void {
    this._open.set(false);
    this._onTouched();
  }

  private openGroup(opt: CascadeOption, level: number): void {
    const path = [...this._activePath().slice(0, level), opt];
    this._activePath.set(path);
    this._focusedPath.set(path);
  }

  onOptionHover(opt: CascadeOption, level: number): void {
    if (!this.open() || !this.getChildren(opt, level).length) return;
    this.openGroup(opt, level);
  }

  onOptionClick(opt: CascadeOption, level: number): void {
    const children = this.getChildren(opt, level);
    if (children.length) {
      this.openGroup(opt, level);
      return;
    }
    const path = [...this._activePath().slice(0, level), opt];
    this._value.set(this.getValue(opt));
    this._selectedPath.set(path.map((p) => this.getLabel(p)));
    this._selectedOptionPath.set(path);
    this._onChange(this._value());
    this.closePanel();
  }

  onKeyDown(e: KeyboardEvent): void {
    if (this.isDisabled() || this.loading()) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.open() ? this.moveFocus(1) : this.openPanel();
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (this.open()) this.moveFocus(-1);
        break;
      case 'ArrowRight':
        if (this.open()) {
          e.preventDefault();
          this.drillIn();
        }
        break;
      case 'ArrowLeft':
        if (this.open()) {
          e.preventDefault();
          this.drillOut();
        }
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.open() ? this.selectFocused() : this.openPanel();
        break;
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          this.closePanel();
        }
        break;
    }
  }

  private moveFocus(delta: number): void {
    const level = Math.max(0, this._focusedPath().length - 1);
    const column = this.levels()[level] ?? [];
    if (!column.length) return;
    const current = this._focusedPath()[level];
    const idx = current ? column.indexOf(current) : -1;
    const next = Math.min(column.length - 1, Math.max(0, idx + delta));
    const path = [...this._focusedPath().slice(0, level), column[next]];
    this._focusedPath.set(path);
  }

  private drillIn(): void {
    const level = this._focusedPath().length - 1;
    if (level < 0) {
      this.moveFocus(1);
      return;
    }
    const opt = this._focusedPath()[level];
    const children = this.getChildren(opt, level);
    if (!children.length) return;
    this.openGroup(opt, level);
    this._focusedPath.set([
      ...this._focusedPath().slice(0, level + 1),
      children[0],
    ]);
  }

  private drillOut(): void {
    const level = this._focusedPath().length - 1;
    if (level <= 0) return;
    this._activePath.set(this._activePath().slice(0, level - 1));
    this._focusedPath.set(this._focusedPath().slice(0, level));
  }

  private selectFocused(): void {
    const level = this._focusedPath().length - 1;
    if (level < 0) return;
    this.onOptionClick(this._focusedPath()[level], level);
  }

  clear(e: Event): void {
    e.stopPropagation();
    this._value.set(null);
    this._selectedPath.set([]);
    this._selectedOptionPath.set([]);
    this._onChange(null);
    this._onTouched();
  }

  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this._el.nativeElement.contains(e.target)) {
      this.closePanel();
    }
  }

  writeValue(v: unknown): void {
    this._value.set(v);
    if (v == null) {
      this._selectedPath.set([]);
      this._selectedOptionPath.set([]);
      return;
    }
    const path = this.findPath(this.options(), v, 0);
    this._selectedPath.set(path.map((p) => this.getLabel(p)));
    this._selectedOptionPath.set(path);
  }

  private findPath(
    options: CascadeOption[],
    value: unknown,
    level: number,
    trail: CascadeOption[] = [],
  ): CascadeOption[] {
    for (const opt of options) {
      const next = [...trail, opt];
      if (this.getValue(opt) === value) return next;
      const found = this.findPath(
        this.getChildren(opt, level),
        value,
        level + 1,
        next,
      );
      if (found.length) return found;
    }
    return [];
  }

  registerOnChange(fn: (v: unknown) => void): void {
    this._onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
