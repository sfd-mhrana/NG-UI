import { NgTemplateOutlet } from '@angular/common';
import {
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
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { PopoverComponent } from '../popover/popover.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type FDatePickerSelectionMode = 'single' | 'multiple' | 'range';
export type FDatePickerView = 'date' | 'month' | 'year';
export type FDatePickerIconDisplay = 'button' | 'input';
export type FDatePickerHourFormat = '12' | '24';
export type FDatePickerAppendTo = 'self' | 'body';
export type FDatePickerValue = Date | Array<Date | null> | null;

interface FDatePickerDay {
  day: number;
  date: Date;
  otherMonth: boolean;
  selected: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  inRange: boolean;
  today: boolean;
  disabled: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function stripTime(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function addMonths(date: Date, n: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + n);
  return d;
}

function addYears(date: Date, n: number): Date {
  const d = new Date(date);
  d.setFullYear(d.getFullYear() + n);
  return d;
}

function startOfWeek(date: Date, firstDay: number): Date {
  const diff = (date.getDay() - firstDay + 7) % 7;
  return addDays(date, -diff);
}

function endOfWeek(date: Date, firstDay: number): Date {
  return addDays(startOfWeek(date, firstDay), 6);
}

function combineDateTime(
  date: Date,
  hour: number,
  minute: number,
  second: number,
): Date {
  const d = new Date(date);
  d.setHours(hour, minute, second, 0);
  return d;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatTime(
  date: Date,
  hourFormat: FDatePickerHourFormat,
  showSeconds: boolean,
): string {
  let h = date.getHours();
  const m = pad2(date.getMinutes());
  const s = pad2(date.getSeconds());
  let suffix = '';
  if (hourFormat === '12') {
    suffix = h >= 12 ? ' PM' : ' AM';
    h = h % 12;
    if (h === 0) h = 12;
  }
  const hh = hourFormat === '12' ? String(h) : pad2(h);
  return showSeconds ? `${hh}:${m}:${s}${suffix}` : `${hh}:${m}${suffix}`;
}

function parseDate(text: string, format: string): Date | null {
  if (!text.trim()) return null;
  const patternMap: Record<string, string> = {
    yyyy: '(\\d{4})',
    yy: '(\\d{2})',
    mm: '(\\d{2})',
    m: '(\\d{1,2})',
    dd: '(\\d{2})',
    d: '(\\d{1,2})',
  };
  const tokens = format.match(/yyyy|yy|mm|m|dd|d|[^a-zA-Z]+/g) ?? [];
  let regexStr = '';
  const order: string[] = [];
  for (const t of tokens) {
    if (patternMap[t]) {
      regexStr += patternMap[t];
      order.push(t);
    } else {
      regexStr += t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  const match = new RegExp(`^${regexStr}$`).exec(text.trim());
  if (!match) return null;
  let year = new Date().getFullYear();
  let month = 0;
  let day = 1;
  order.forEach((t, i) => {
    const v = parseInt(match[i + 1], 10);
    if (t === 'yyyy') year = v;
    else if (t === 'yy') year = 2000 + v;
    else if (t === 'mm' || t === 'm') month = v - 1;
    else if (t === 'dd' || t === 'd') day = v;
  });
  const date = new Date(year, month, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

@Component({
  selector: 'f-datepicker',
  imports: [UiIconComponent, NgTemplateOutlet, PopoverComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickerComponent),
      multi: true,
    },
  ],
  host: {
    '[class]': 'hostClass()',
    '[style]': 'style()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    @if (inline()) {
      <div [class]="inlinePanelClass()">
        <ng-container [ngTemplateOutlet]="panelContent" />
      </div>
    } @else {
      <div class="relative">
        <div [class]="wrapperClass()">
          @if (iconDisplay() === 'input' && showIcon()) {
            <span
              class="inline-flex items-center justify-center pl-2 text-(--f-form-field-placeholder-color)"
            >
              <ui-icon name="calendar" class="text-sm"></ui-icon>
            </span>
          }
          <input
            #inputEl
            type="text"
            [class]="inputClass()"
            [id]="inputId()"
            [readOnly]="readonlyInput()"
            [disabled]="isDisabled()"
            [value]="displayValue()"
            [placeholder]="placeholder()"
            [attr.aria-invalid]="invalid() ? true : null"
            [attr.aria-readonly]="readonly() ? true : null"
            (click)="toggleCalendar($event)"
            (keydown)="onInputKeyDown($event)"
            (change)="onInputChange($any($event.target).value)"
          />
          @if (showClear() && hasValue() && !isDisabled() && !readonly()) {
            <button
              type="button"
              class="inline-flex items-center justify-center px-1 text-(--f-form-field-placeholder-color) hover:text-(--f-text-color) cursor-pointer"
              (click)="clear($event)"
              aria-label="Clear"
            >
              <ui-icon name="times" class="text-xs"></ui-icon>
            </button>
          }
          @if (showIcon() && iconDisplay() === 'button') {
            <button
              type="button"
              class="inline-flex items-center justify-center px-2 text-(--f-form-field-placeholder-color) border-l border-(--f-content-border-color) cursor-pointer"
              (click)="toggleCalendar($event)"
              aria-label="Choose date"
            >
              <ui-icon name="calendar" class="text-sm"></ui-icon>
            </button>
          }
        </div>

        @if (appendTo() === 'body') {
          <f-popover #pop [dismissable]="true" [focusOnShow]="false">
            <div class="p-3 min-w-64" (keydown.escape)="closeAndFocusInput()">
              <ng-container [ngTemplateOutlet]="panelContent" />
            </div>
          </f-popover>
        } @else if (open()) {
          <div
            class="absolute z-50 mt-1 bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay p-3 min-w-64"
            (keydown.escape)="closeAndFocusInput()"
          >
            <ng-container [ngTemplateOutlet]="panelContent" />
          </div>
        }
      </div>
    }

    <ng-template #panelContent>
      @if (gridMode() === 'date') {
        <div class="flex gap-4">
          @for (
            mv of calendarMonths();
            track mv.month + '-' + mv.year;
            let i = $index
          ) {
            <div class="w-full">
              <div class="flex items-center justify-between mb-3">
                @if (headerTpl()) {
                  <ng-container
                    [ngTemplateOutlet]="headerTpl()"
                    [ngTemplateOutletContext]="{ $implicit: mv }"
                  />
                } @else {
                  @if (i === 0) {
                    <button
                      type="button"
                      class="inline-flex items-center justify-center p-1 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
                      [attr.aria-label]="prevAriaLabel()"
                      (click)="onPrevClick()"
                    >
                      <ui-icon name="chevron-left" class="text-xs"></ui-icon>
                    </button>
                  } @else {
                    <span class="w-6"></span>
                  }
                  <span class="flex items-center gap-1">
                    <button
                      type="button"
                      class="text-sm font-semibold px-1 py-0.5 rounded-md hover:bg-(--f-content-hover-background) cursor-pointer"
                      [disabled]="view() !== 'date'"
                      (click)="onHeaderMonthClick()"
                    >
                      {{ MONTHS[mv.month] }}
                    </button>
                    <button
                      type="button"
                      class="text-sm font-semibold px-1 py-0.5 rounded-md hover:bg-(--f-content-hover-background) cursor-pointer"
                      [disabled]="view() !== 'date'"
                      (click)="onHeaderYearClick()"
                    >
                      {{ mv.year }}
                    </button>
                  </span>
                  @if (i === calendarMonths().length - 1) {
                    <button
                      type="button"
                      class="inline-flex items-center justify-center p-1 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
                      [attr.aria-label]="nextAriaLabel()"
                      (click)="onNextClick()"
                    >
                      <ui-icon name="chevron-right" class="text-xs"></ui-icon>
                    </button>
                  } @else {
                    <span class="w-6"></span>
                  }
                }
              </div>
              <div class="grid grid-cols-7 gap-0.5 mb-1">
                @for (d of orderedDayNames(); track d) {
                  <div
                    class="text-center text-xs text-(--f-text-muted-color) py-1"
                  >
                    {{ d }}
                  </div>
                }
              </div>
              <div
                class="grid grid-cols-7 gap-0.5"
                role="grid"
                [attr.aria-label]="MONTHS[mv.month] + ' ' + mv.year"
                (keydown)="onGridKeyDown($event)"
              >
                @for (
                  day of daysFor(mv.month, mv.year);
                  track day.date.getTime()
                ) {
                  @if (day.otherMonth && !showOtherMonths()) {
                    <span class="invisible"></span>
                  } @else {
                    <button
                      type="button"
                      [id]="cellId(day.date)"
                      role="gridcell"
                      [attr.aria-selected]="day.selected"
                      [attr.aria-label]="day.date.toDateString()"
                      [tabindex]="isFocusedDay(day.date) ? 0 : -1"
                      [class]="dayClass(day)"
                      [disabled]="day.disabled"
                      (click)="onDayClick(day)"
                      (focus)="onDayFocus(day)"
                    >
                      @if (dateTpl()) {
                        <ng-container
                          [ngTemplateOutlet]="dateTpl()"
                          [ngTemplateOutletContext]="{ $implicit: day.date }"
                        />
                      } @else {
                        {{ day.day }}
                      }
                    </button>
                  }
                }
              </div>
            </div>
          }
        </div>
      } @else if (gridMode() === 'month') {
        <div class="flex items-center justify-between mb-3">
          <button
            type="button"
            class="inline-flex items-center justify-center p-1 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
            [attr.aria-label]="prevAriaLabel()"
            (click)="onPrevClick()"
          >
            <ui-icon name="chevron-left" class="text-xs"></ui-icon>
          </button>
          <button
            type="button"
            class="text-sm font-semibold px-1 py-0.5 rounded-md hover:bg-(--f-content-hover-background) cursor-pointer"
            [disabled]="view() !== 'date'"
            (click)="onHeaderYearClick()"
          >
            {{ viewYear() }}
          </button>
          <button
            type="button"
            class="inline-flex items-center justify-center p-1 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
            [attr.aria-label]="nextAriaLabel()"
            (click)="onNextClick()"
          >
            <ui-icon name="chevron-right" class="text-xs"></ui-icon>
          </button>
        </div>
        <div
          class="grid grid-cols-3 gap-1.5"
          role="grid"
          [attr.aria-label]="'Select month'"
        >
          @for (m of MONTH_SHORT; track m; let i = $index) {
            <button
              type="button"
              role="gridcell"
              [attr.aria-selected]="i === viewMonth()"
              [class]="monthClass(i)"
              (click)="selectMonth(i)"
            >
              {{ m }}
            </button>
          }
        </div>
      } @else {
        <div class="flex items-center justify-between mb-3">
          <button
            type="button"
            class="inline-flex items-center justify-center p-1 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
            [attr.aria-label]="prevAriaLabel()"
            (click)="onPrevClick()"
          >
            <ui-icon name="chevron-left" class="text-xs"></ui-icon>
          </button>
          <span class="text-sm font-semibold"
            >{{ yearGridYears()[0] }} -
            {{ yearGridYears()[yearGridYears().length - 1] }}</span
          >
          <button
            type="button"
            class="inline-flex items-center justify-center p-1 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
            [attr.aria-label]="nextAriaLabel()"
            (click)="onNextClick()"
          >
            <ui-icon name="chevron-right" class="text-xs"></ui-icon>
          </button>
        </div>
        <div
          class="grid grid-cols-3 gap-1.5"
          role="grid"
          [attr.aria-label]="'Select year'"
        >
          @for (y of yearGridYears(); track y) {
            <button
              type="button"
              role="gridcell"
              [attr.aria-selected]="y === viewYear()"
              [class]="yearClass(y)"
              (click)="selectYear(y)"
            >
              {{ y }}
            </button>
          }
        </div>
      }

      @if (gridMode() === 'date' && (showTime() || timeOnly())) {
        <div
          class="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-(--f-content-border-color)"
        >
          <div class="flex flex-col items-center">
            <button
              type="button"
              class="p-0.5 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
              (click)="incrementHour()"
              aria-label="Increment hour"
            >
              <ui-icon name="chevron-up" class="text-xs"></ui-icon>
            </button>
            <span class="text-sm font-mono tabular-nums w-6 text-center">{{
              displayHourText()
            }}</span>
            <button
              type="button"
              class="p-0.5 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
              (click)="decrementHour()"
              aria-label="Decrement hour"
            >
              <ui-icon name="chevron-down" class="text-xs"></ui-icon>
            </button>
          </div>
          <span class="text-sm font-semibold">:</span>
          <div class="flex flex-col items-center">
            <button
              type="button"
              class="p-0.5 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
              (click)="incrementMinute()"
              aria-label="Increment minute"
            >
              <ui-icon name="chevron-up" class="text-xs"></ui-icon>
            </button>
            <span class="text-sm font-mono tabular-nums w-6 text-center">{{
              pad2(timeMinute())
            }}</span>
            <button
              type="button"
              class="p-0.5 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
              (click)="decrementMinute()"
              aria-label="Decrement minute"
            >
              <ui-icon name="chevron-down" class="text-xs"></ui-icon>
            </button>
          </div>
          @if (showSeconds()) {
            <span class="text-sm font-semibold">:</span>
            <div class="flex flex-col items-center">
              <button
                type="button"
                class="p-0.5 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
                (click)="incrementSecond()"
                aria-label="Increment second"
              >
                <ui-icon name="chevron-up" class="text-xs"></ui-icon>
              </button>
              <span class="text-sm font-mono tabular-nums w-6 text-center">{{
                pad2(timeSecond())
              }}</span>
              <button
                type="button"
                class="p-0.5 hover:bg-(--f-content-hover-background) rounded-md cursor-pointer"
                (click)="decrementSecond()"
                aria-label="Decrement second"
              >
                <ui-icon name="chevron-down" class="text-xs"></ui-icon>
              </button>
            </div>
          }
          @if (hourFormat() === '12') {
            <button
              type="button"
              class="ml-1 px-2 py-1 text-xs font-semibold rounded-md border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) cursor-pointer"
              (click)="togglePeriod()"
            >
              {{ isPM() ? 'PM' : 'AM' }}
            </button>
          }
        </div>
      }

      @if (footerTpl()) {
        <div class="mt-3 pt-2 border-t border-(--f-content-border-color)">
          <ng-container [ngTemplateOutlet]="footerTpl()" />
        </div>
      } @else if (showButtonBar()) {
        <div
          class="flex items-center justify-between mt-3 pt-2 border-t border-(--f-content-border-color)"
        >
          <button
            type="button"
            class="text-xs font-medium text-primary hover:underline cursor-pointer"
            (click)="handleTodayClick()"
          >
            Today
          </button>
          <button
            type="button"
            class="text-xs font-medium text-(--f-text-muted-color) hover:underline cursor-pointer"
            (click)="handleClearClick()"
          >
            Clear
          </button>
        </div>
      }
    </ng-template>
  `,
})
export class DatePickerComponent implements ControlValueAccessor {
  private static idCounter = 0;
  private readonly _instanceId = `f-datepicker-${++DatePickerComponent.idCounter}`;

  readonly MONTHS = MONTH_NAMES;
  readonly MONTH_SHORT = MONTH_SHORT_NAMES;

  readonly placeholder = input<string>('Select date');
  readonly dateFormat = input<string>('mm/dd/yy');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  readonly readonly = input(false, { transform: booleanAttribute });
  readonly readonlyInput = input(true, { transform: booleanAttribute });
  readonly showTime = input(false, { transform: booleanAttribute });
  readonly timeOnly = input(false, { transform: booleanAttribute });
  readonly hourFormat = input<FDatePickerHourFormat>('24');
  readonly showSeconds = input(false, { transform: booleanAttribute });
  readonly selectionMode = input<FDatePickerSelectionMode>('single');
  readonly minDate = input<Date | null | undefined>(null);
  readonly maxDate = input<Date | null | undefined>(null);
  readonly disabledDates = input<Date[]>([]);
  readonly disabledDays = input<number[]>([]);
  readonly inputId = input<string>('');
  readonly invalid = input(false, { transform: booleanAttribute });
  // Overwritten with the field's touch state when bound via signal forms [formField]
  readonly touched = input(true);
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly inputStyleClass = input<string>('');
  // Defaults to true: the icon button was always rendered before this input
  // was wired up, so keeping it on by default preserves existing pages that
  // never explicitly set [showIcon].
  readonly showIcon = input(true, { transform: booleanAttribute });
  readonly iconDisplay = input<FDatePickerIconDisplay>('button');
  readonly showButtonBar = input(false, { transform: booleanAttribute });
  readonly inline = input(false, { transform: booleanAttribute });
  readonly numberOfMonths = input(1, { transform: numberAttribute });
  readonly view = input<FDatePickerView>('date');
  readonly showOtherMonths = input(true, { transform: booleanAttribute });
  readonly selectOtherMonths = input(false, { transform: booleanAttribute });
  readonly firstDayOfWeek = input(0, { transform: numberAttribute });
  readonly appendTo = input<FDatePickerAppendTo>('body');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  readonly onBlur = output<void>();
  readonly onSelect = output<Date>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onClearClick = output<void>();
  readonly onTodayClick = output<void>();
  readonly onMonthChange = output<{ month: number; year: number }>();
  readonly onYearChange = output<{ month: number; year: number }>();

  private readonly _value = signal<FDatePickerValue>(null);
  readonly value = this._value.asReadonly();
  private readonly _open = signal(false);
  private readonly _viewMonth = signal(new Date().getMonth());
  readonly viewMonth = this._viewMonth.asReadonly();
  private readonly _viewYear = signal(new Date().getFullYear());
  readonly viewYear = this._viewYear.asReadonly();
  private readonly _gridMode = signal<FDatePickerView>('date');
  readonly gridMode = computed(() =>
    this.view() !== 'date' ? this.view() : this._gridMode(),
  );
  private readonly _focusedDate = signal<Date | null>(null);

  private readonly _timeHour = signal(0);
  private readonly _timeMinute = signal(0);
  private readonly _timeSecond = signal(0);
  readonly timeMinute = this._timeMinute.asReadonly();
  readonly timeSecond = this._timeSecond.asReadonly();
  readonly displayHourText = computed(() => {
    const h = this._timeHour();
    if (this.hourFormat() === '12') {
      const h12 = h % 12;
      return pad2(h12 === 0 ? 12 : h12);
    }
    return pad2(h);
  });
  readonly isPM = computed(() => this._timeHour() >= 12);

  private readonly popoverRef = viewChild<PopoverComponent>('pop');
  private readonly _inputRef =
    viewChild<ElementRef<HTMLInputElement>>('inputEl');

  readonly open = computed(() =>
    this.appendTo() === 'body'
      ? (this.popoverRef()?.visible() ?? false)
      : this._open(),
  );

  private readonly _el = inject(ElementRef);
  private _onChange: (v: FDatePickerValue) => void = () => {};
  private _onTouched: () => void = () => {};
  private _wasOpen = false;

  readonly headerRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerRef = contentChild<TemplateRef<unknown>>('footer');
  readonly dateRef = contentChild<TemplateRef<unknown>>('date');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<unknown> | null {
    return (
      this.fTemplates().find((t) => t.fTemplate() === name)?.templateRef ?? null
    );
  }

  readonly headerTpl = computed<TemplateRef<unknown> | null>(
    () => this.headerRef() ?? this.namedTemplate('header'),
  );
  readonly footerTpl = computed<TemplateRef<unknown> | null>(
    () => this.footerRef() ?? this.namedTemplate('footer'),
  );
  readonly dateTpl = computed<TemplateRef<unknown> | null>(
    () => this.dateRef() ?? this.namedTemplate('date'),
  );

  readonly orderedDayNames = computed(() => {
    const start = this.firstDayOfWeek();
    return [...DAY_NAMES.slice(start), ...DAY_NAMES.slice(0, start)];
  });

  readonly calendarMonths = computed(() => {
    const n = Math.max(1, this.numberOfMonths());
    const result: { month: number; year: number }[] = [];
    let m = this.viewMonth();
    let y = this.viewYear();
    for (let i = 0; i < n; i++) {
      result.push({ month: m, year: y });
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }
    return result;
  });

  readonly yearGridYears = computed(() => {
    const start = this.viewYear() - 5;
    return Array.from({ length: 12 }, (_, i) => start + i);
  });

  readonly inlinePanelClass = computed(
    () =>
      `inline-block bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay-shape p-3 min-w-64 ${this.styleClass()}`,
  );

  readonly hasValue = computed(() => {
    const v = this.value();
    if (v == null) return false;
    if (Array.isArray(v)) return v.some((d) => d instanceof Date);
    return true;
  });

  readonly displayValue = computed(() => {
    const v = this.value();
    if (v == null) return '';
    const mode = this.selectionMode();
    const fmt = this.dateFormat();
    const withTime = (d: Date) => {
      if (this.timeOnly())
        return formatTime(d, this.hourFormat(), this.showSeconds());
      const base = this.formatDate(d, fmt);
      return this.showTime()
        ? `${base} ${formatTime(d, this.hourFormat(), this.showSeconds())}`
        : base;
    };
    if (mode === 'single' && v instanceof Date) return withTime(v);
    if (mode === 'multiple' && Array.isArray(v))
      return v
        .filter((d): d is Date => d instanceof Date)
        .map(withTime)
        .join(', ');
    if (mode === 'range' && Array.isArray(v)) {
      const [start, end] = v;
      if (!start) return '';
      return end ? `${withTime(start)} - ${withTime(end)}` : withTime(start);
    }
    return '';
  });

  readonly wrapperClass = computed(() => {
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
      : '';
    return `flex items-center border f-field-shape overflow-hidden bg-(--f-form-field-background) focus-within:ring-focus transition-all duration-[var(--f-transition-duration)] ${stateClass} ${disabledClass}`;
  });

  readonly inputClass = computed(() => {
    const cursor = this.readonlyInput() ? 'cursor-pointer ' : '';
    return `block w-full f-field text-sm bg-(--f-form-field-background) text-(--f-form-field-color) placeholder:text-(--f-form-field-placeholder-color) focus:outline-none ${cursor}${this.inputStyleClass()}`;
  });

  readonly prevAriaLabel = computed(() => {
    switch (this.gridMode()) {
      case 'month':
        return 'Previous year';
      case 'year':
        return 'Previous years';
      default:
        return 'Previous month';
    }
  });

  readonly nextAriaLabel = computed(() => {
    switch (this.gridMode()) {
      case 'month':
        return 'Next year';
      case 'year':
        return 'Next years';
      default:
        return 'Next month';
    }
  });

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
    effect(() => {
      const isOpen = this.open();
      if (isOpen === this._wasOpen) return;
      this._wasOpen = isOpen;
      if (isOpen) {
        if (this.view() === 'date') this._gridMode.set('date');
        const anchor = this.currentAnchorDate();
        this._focusedDate.set(anchor);
        this.syncViewToDate(anchor);
        if (this.showTime() || this.timeOnly()) {
          const v = this.value();
          const base = v instanceof Date ? v : anchor;
          this._timeHour.set(base.getHours());
          this._timeMinute.set(base.getMinutes());
          this._timeSecond.set(base.getSeconds());
        }
        this.onShow.emit();
        queueMicrotask(() => this.focusGridCell());
      } else {
        this._onTouched();
        this.onBlur.emit();
        this.onHide.emit();
      }
    });
  }

  private currentAnchorDate(): Date {
    const v = this.value();
    if (v instanceof Date) return v;
    if (Array.isArray(v)) {
      const found = [...v].reverse().find((d): d is Date => d instanceof Date);
      if (found) return found;
    }
    return new Date();
  }

  private syncViewToDate(date: Date): void {
    const inView = this.calendarMonths().some(
      (m) => m.month === date.getMonth() && m.year === date.getFullYear(),
    );
    if (!inView) {
      this._viewMonth.set(date.getMonth());
      this._viewYear.set(date.getFullYear());
    }
  }

  cellId(date: Date): string {
    return `${this._instanceId}-cell-${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  }

  isFocusedDay(date: Date): boolean {
    return isSameDay(date, this._focusedDate());
  }

  onDayFocus(day: FDatePickerDay): void {
    this._focusedDate.set(day.date);
  }

  private focusGridCell(): void {
    const d = this._focusedDate();
    if (!d || typeof document === 'undefined') return;
    document.getElementById(this.cellId(d))?.focus();
  }

  private isDateDisabled(date: Date): boolean {
    const min = this.minDate();
    const max = this.maxDate();
    if (min && stripTime(date) < stripTime(min)) return true;
    if (max && stripTime(date) > stripTime(max)) return true;
    if (this.disabledDays().includes(date.getDay())) return true;
    if (this.disabledDates().some((d) => isSameDay(d, date))) return true;
    return false;
  }

  daysFor(month: number, year: number): FDatePickerDay[] {
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstOfMonth.getDay() - this.firstDayOfWeek() + 7) % 7;
    const days: FDatePickerDay[] = [];

    if (startOffset > 0) {
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const prevDaysInMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
      for (let i = startOffset - 1; i >= 0; i--) {
        days.push(
          this.buildDay(
            new Date(prevYear, prevMonth, prevDaysInMonth - i),
            true,
          ),
        );
      }
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(this.buildDay(new Date(year, month, d), false));
    }
    const remainder = days.length % 7;
    if (remainder > 0) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      for (let d = 1; d <= 7 - remainder; d++) {
        days.push(this.buildDay(new Date(nextYear, nextMonth, d), true));
      }
    }
    return days;
  }

  private buildDay(date: Date, otherMonth: boolean): FDatePickerDay {
    const value = this.value();
    const mode = this.selectionMode();
    let selected = false;
    let rangeStart = false;
    let rangeEnd = false;
    let inRange = false;
    if (mode === 'single' && value instanceof Date) {
      selected = isSameDay(value, date);
    } else if (mode === 'multiple' && Array.isArray(value)) {
      selected = value.some((d) => isSameDay(d, date));
    } else if (mode === 'range' && Array.isArray(value)) {
      const [start, end] = value;
      rangeStart = isSameDay(start, date);
      rangeEnd = isSameDay(end, date);
      selected = rangeStart || rangeEnd;
      if (start && end)
        inRange = date > stripTime(start) && date < stripTime(end);
    }
    return {
      day: date.getDate(),
      date,
      otherMonth,
      selected,
      rangeStart,
      rangeEnd,
      inRange,
      today: isSameDay(date, new Date()),
      disabled:
        this.isDateDisabled(date) || (otherMonth && !this.selectOtherMonths()),
    };
  }

  dayClass(day: FDatePickerDay): string {
    const base =
      'relative text-center text-sm py-1.5 transition-colors focus:outline-none focus-visible:ring-focus disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none cursor-pointer';
    if (day.otherMonth && !this.selectOtherMonths()) {
      return `${base} text-(--f-text-muted-color) opacity-60 rounded-md`;
    }
    if (this.selectionMode() === 'range' && (day.rangeStart || day.rangeEnd)) {
      const shape =
        day.rangeStart && day.rangeEnd
          ? 'rounded-md'
          : day.rangeStart
            ? 'rounded-l-md'
            : 'rounded-r-md';
      return `${base} bg-primary text-primary-contrast ${shape}`;
    }
    if (day.inRange) {
      return `${base} bg-(--f-highlight-background) text-(--f-highlight-color)`;
    }
    if (day.selected) {
      return `${base} bg-primary text-primary-contrast rounded-md`;
    }
    if (day.today) {
      return `${base} rounded-md font-semibold text-primary hover:bg-(--f-content-hover-background)`;
    }
    return `${base} rounded-md hover:bg-(--f-content-hover-background) ${day.otherMonth ? 'text-(--f-text-muted-color)' : ''}`;
  }

  monthClass(index: number): string {
    const base =
      'text-sm py-2.5 rounded-md transition-colors cursor-pointer focus:outline-none focus-visible:ring-focus';
    if (index === this.viewMonth()) {
      return `${base} bg-primary text-primary-contrast`;
    }
    return `${base} hover:bg-(--f-content-hover-background)`;
  }

  yearClass(year: number): string {
    const base =
      'text-sm py-2.5 rounded-md transition-colors cursor-pointer focus:outline-none focus-visible:ring-focus';
    if (year === this.viewYear()) {
      return `${base} bg-primary text-primary-contrast`;
    }
    return `${base} hover:bg-(--f-content-hover-background)`;
  }

  private formatDate(date: Date, format: string): string {
    const yyyy = String(date.getFullYear());
    const yy = yyyy.slice(-2);
    const month = date.getMonth() + 1;
    const mm = pad2(month);
    const day = date.getDate();
    const dd = pad2(day);
    return format
      .replace(/yyyy/g, yyyy)
      .replace(/yy/g, yy)
      .replace(/mm/g, mm)
      .replace(/m/g, String(month))
      .replace(/dd/g, dd)
      .replace(/d/g, String(day));
  }

  pad2(n: number): string {
    return pad2(n);
  }

  onDocumentClick(e: MouseEvent): void {
    if (
      this.appendTo() === 'self' &&
      this.open() &&
      !this._el.nativeElement.contains(e.target)
    ) {
      this._open.set(false);
    }
  }

  onInputKeyDown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    switch (event.key) {
      case 'ArrowDown':
        if (!this.open()) {
          event.preventDefault();
          this.toggleCalendar(event);
        }
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.closeAndFocusInput();
        }
        break;
    }
  }

  onInputChange(text: string): void {
    if (this.readonlyInput() || this.isDisabled() || this.readonly()) return;
    if (!text) {
      this.commitValue(null);
      return;
    }
    const parsed = parseDate(text, this.dateFormat());
    if (parsed && !this.isDateDisabled(parsed)) this.selectDate(parsed);
  }

  toggleCalendar(event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    if (this.appendTo() === 'body') this.popoverRef()?.toggle(event);
    else this._open.update((v) => !v);
  }

  private closePanel(): void {
    if (this.appendTo() === 'body') this.popoverRef()?.hide();
    else this._open.set(false);
  }

  closeAndFocusInput(): void {
    this.closePanel();
    this._inputRef()?.nativeElement.focus();
  }

  clear(event: Event): void {
    event.stopPropagation();
    this.commitValue(null);
  }

  private commitValue(v: FDatePickerValue): void {
    this._value.set(v);
    this._onChange(v);
    this._onTouched();
  }

  onDayClick(day: FDatePickerDay): void {
    if (day.disabled || this.readonly()) return;
    if (day.otherMonth) {
      this._viewMonth.set(day.date.getMonth());
      this._viewYear.set(day.date.getFullYear());
    }
    this._focusedDate.set(day.date);
    this.selectDate(day.date);
  }

  selectDate(date: Date): void {
    if (this.isDateDisabled(date) || this.readonly()) return;
    const mode = this.selectionMode();
    let finalDate = date;
    if (this.showTime() && !this.timeOnly()) {
      finalDate = combineDateTime(
        date,
        this._timeHour(),
        this._timeMinute(),
        this._timeSecond(),
      );
    }

    if (mode === 'single') {
      this.commitValue(finalDate);
      this.onSelect.emit(finalDate);
      if (!this.showTime()) this.closePanel();
      return;
    }

    if (mode === 'multiple') {
      const arr = Array.isArray(this.value())
        ? [...(this.value() as Date[])]
        : [];
      const idx = arr.findIndex((d) => isSameDay(d, finalDate));
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(finalDate);
      arr.sort((a, b) => a.getTime() - b.getTime());
      this.commitValue(arr);
      this.onSelect.emit(finalDate);
      return;
    }

    const cur = Array.isArray(this.value())
      ? (this.value() as (Date | null)[])
      : [];
    const [start, end] = cur;
    let next: (Date | null)[];
    if (!start || (start && end)) {
      next = [finalDate, null];
    } else if (finalDate < start) {
      next = [finalDate, start];
    } else {
      next = [start, finalDate];
    }
    this.commitValue(next);
    this.onSelect.emit(finalDate);
    if (next[0] && next[1]) this.closePanel();
  }

  handleTodayClick(): void {
    const today = new Date();
    this._viewMonth.set(today.getMonth());
    this._viewYear.set(today.getFullYear());
    this._gridMode.set('date');
    this.selectDate(today);
    this.onTodayClick.emit();
  }

  handleClearClick(): void {
    this.commitValue(null);
    this.closePanel();
    this.onClearClick.emit();
  }

  onHeaderMonthClick(): void {
    if (this.view() !== 'date') return;
    this._gridMode.set('month');
  }

  onHeaderYearClick(): void {
    if (this.view() !== 'date') return;
    this._gridMode.set('year');
  }

  selectMonth(m: number): void {
    this._viewMonth.set(m);
    if (this.view() === 'month') {
      this.selectDate(new Date(this.viewYear(), m, 1));
    } else {
      this._gridMode.set('date');
    }
    this.emitNavChange();
  }

  selectYear(y: number): void {
    this._viewYear.set(y);
    if (this.view() === 'year') {
      this.selectDate(new Date(y, 0, 1));
    } else {
      this._gridMode.set(this.view() === 'date' ? 'month' : 'year');
    }
    this.emitNavChange();
  }

  private emitNavChange(): void {
    const payload = { month: this.viewMonth() + 1, year: this.viewYear() };
    this.onMonthChange.emit(payload);
    this.onYearChange.emit(payload);
  }

  onPrevClick(): void {
    switch (this.gridMode()) {
      case 'date':
        this.prevMonth();
        break;
      case 'month':
        this._viewYear.update((y) => y - 1);
        this.emitNavChange();
        break;
      case 'year':
        this._viewYear.update((y) => y - 12);
        this.emitNavChange();
        break;
    }
  }

  onNextClick(): void {
    switch (this.gridMode()) {
      case 'date':
        this.nextMonth();
        break;
      case 'month':
        this._viewYear.update((y) => y + 1);
        this.emitNavChange();
        break;
      case 'year':
        this._viewYear.update((y) => y + 12);
        this.emitNavChange();
        break;
    }
  }

  prevMonth(): void {
    if (this.viewMonth() === 0) {
      this._viewMonth.set(11);
      this._viewYear.update((y) => y - 1);
    } else this._viewMonth.update((m) => m - 1);
    this.emitNavChange();
  }

  nextMonth(): void {
    if (this.viewMonth() === 11) {
      this._viewMonth.set(0);
      this._viewYear.update((y) => y + 1);
    } else this._viewMonth.update((m) => m + 1);
    this.emitNavChange();
  }

  onGridKeyDown(event: KeyboardEvent): void {
    const cur = this._focusedDate() ?? this.currentAnchorDate();
    let next: Date | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = addDays(cur, 1);
        break;
      case 'ArrowLeft':
        next = addDays(cur, -1);
        break;
      case 'ArrowDown':
        next = addDays(cur, 7);
        break;
      case 'ArrowUp':
        next = addDays(cur, -7);
        break;
      case 'Home':
        next = startOfWeek(cur, this.firstDayOfWeek());
        break;
      case 'End':
        next = endOfWeek(cur, this.firstDayOfWeek());
        break;
      case 'PageUp':
        next = event.shiftKey ? addYears(cur, -1) : addMonths(cur, -1);
        break;
      case 'PageDown':
        next = event.shiftKey ? addYears(cur, 1) : addMonths(cur, 1);
        break;
      case 'Escape':
        event.preventDefault();
        this.closeAndFocusInput();
        return;
      default:
        return;
    }
    event.preventDefault();
    if (next) {
      this._focusedDate.set(next);
      this.syncViewToDate(next);
      queueMicrotask(() => this.focusGridCell());
    }
  }

  private commitTimeChange(): void {
    if (this.timeOnly()) {
      const base =
        this.value() instanceof Date ? (this.value() as Date) : new Date();
      this.commitValue(
        combineDateTime(
          base,
          this._timeHour(),
          this._timeMinute(),
          this._timeSecond(),
        ),
      );
      return;
    }
    const v = this.value();
    if (v instanceof Date) {
      this.commitValue(
        combineDateTime(
          v,
          this._timeHour(),
          this._timeMinute(),
          this._timeSecond(),
        ),
      );
    }
  }

  incrementHour(): void {
    this._timeHour.update((h) => (h + 1) % 24);
    this.commitTimeChange();
  }
  decrementHour(): void {
    this._timeHour.update((h) => (h + 23) % 24);
    this.commitTimeChange();
  }
  incrementMinute(): void {
    this._timeMinute.update((m) => (m + 1) % 60);
    this.commitTimeChange();
  }
  decrementMinute(): void {
    this._timeMinute.update((m) => (m + 59) % 60);
    this.commitTimeChange();
  }
  incrementSecond(): void {
    this._timeSecond.update((s) => (s + 1) % 60);
    this.commitTimeChange();
  }
  decrementSecond(): void {
    this._timeSecond.update((s) => (s + 59) % 60);
    this.commitTimeChange();
  }
  togglePeriod(): void {
    this._timeHour.update((h) => (h + 12) % 24);
    this.commitTimeChange();
  }

  writeValue(v: FDatePickerValue): void {
    this._value.set(v ?? null);
  }
  registerOnChange(fn: (v: FDatePickerValue) => void): void {
    this._onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
