import {
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { PopoverComponent } from '../popover/popover.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type ColorFormat = 'hex' | 'rgb' | 'hsb';
export type ColorPickerChangeEvent = { value: string };
export type ColorPickerAppendTo = 'self' | 'body';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.substring(0, 2), 16) || 0,
    parseInt(clean.substring(2, 4), 16) || 0,
    parseInt(clean.substring(4, 6), 16) || 0,
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsb(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : delta / max;
  return [Math.round(h), Math.round(s * 100), Math.round(max * 100)];
}

function hsbToRgb(h: number, s: number, b: number): [number, number, number] {
  s /= 100; b /= 100;
  const k = (n: number) => (n + h / 60) % 6;
  const f = (n: number) => b * (1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1)));
  return [Math.round(f(5) * 255), Math.round(f(3) * 255), Math.round(f(1) * 255)];
}

function formatColor(hex: string, format: ColorFormat): string {
  if (format === 'hex') return hex;
  const [r, g, b] = hexToRgb(hex);
  if (format === 'rgb') return `rgb(${r}, ${g}, ${b})`;
  const [h, s, br] = rgbToHsb(r, g, b);
  return `hsb(${h}, ${s}%, ${br}%)`;
}

function parseColor(value: string): string {
  const v = value.trim();
  if (v.startsWith('#')) return v;
  const rgbMatch = v.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (rgbMatch) return rgbToHex(+rgbMatch[1], +rgbMatch[2], +rgbMatch[3]);
  const hsbMatch = v.match(/^hsb\(\s*(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?\s*\)$/i);
  if (hsbMatch) {
    const [r, g, b] = hsbToRgb(+hsbMatch[1], +hsbMatch[2], +hsbMatch[3]);
    return rgbToHex(r, g, b);
  }
  return '#000000';
}

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#000000', '#ffffff',
  '#6b7280', '#1f2937', '#d1d5db', '#fef9c3', '#dcfce7', '#dbeafe',
];

@Component({
  selector: 'f-colorpicker',
  imports: [FormsModule, NgTemplateOutlet, PopoverComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ColorPickerComponent), multi: true }],
  host: {
    '[class]': 'hostClass()',
    '[style]': 'style()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    @if (inline()) {
      <ng-container [ngTemplateOutlet]="pickerPanel" />
    } @else {
      <button
        type="button"
        class="w-8 h-8 rounded-lg border-2 border-(--f-content-border-color) shadow-sm hover:border-(--f-form-field-hover-border-color) transition-all cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-focus disabled:opacity-60 disabled:cursor-not-allowed"
        [style.background-color]="value()"
        [disabled]="isDisabled()"
        (click)="togglePanel($event)"
        (keydown)="onTriggerKeydown($event)"
        [attr.aria-label]="ariaLabel()"
        aria-haspopup="dialog"
        [attr.aria-expanded]="open()"
      ></button>

      @if (appendTo() === 'body') {
        <f-popover #pop [dismissable]="true">
          <div class="p-3 w-56 space-y-3" (keydown.escape)="closePanel()">
            <ng-container [ngTemplateOutlet]="pickerPanel" />
          </div>
        </f-popover>
      } @else if (open()) {
        <div
          class="absolute z-50 top-10 left-0 bg-(--f-overlay-popover-background) border border-(--f-content-border-color) f-overlay p-3 w-56 space-y-3"
          (keydown.escape)="closePanel()"
        >
          <ng-container [ngTemplateOutlet]="pickerPanel" />
        </div>
      }
    }

    <ng-template #pickerPanel>
      <div class="space-y-3">
        <div class="flex flex-wrap gap-1.5">
          @for (color of presetColors; track color) {
            <button
              type="button"
              class="w-6 h-6 rounded-md border border-(--f-content-border-color) hover:scale-110 transition-transform cursor-pointer focus:outline-none focus-visible:ring-focus"
              [style.background-color]="color"
              [class.ring-2]="value() === color"
              [class.ring-primary]="value() === color"
              (click)="selectPreset(color)"
              [attr.title]="color"
              [attr.aria-label]="color"
            ></button>
          }
        </div>

        <div class="flex items-center gap-2">
          <div
            class="w-7 h-7 rounded-md border border-(--f-content-border-color) shrink-0"
            [style.background-color]="value()"
          ></div>
          <input
            type="text"
            class="flex-1 px-2 py-1 text-xs border border-(--f-form-field-border-color) rounded-lg focus:outline-none focus-visible:ring-focus font-mono uppercase"
            [ngModel]="hexInput()"
            (ngModelChange)="onHexInput($event)"
            maxlength="7"
            placeholder="#000000"
            [attr.aria-label]="'Hex value'"
          />
          <input
            type="color"
            class="w-7 h-7 rounded-md cursor-pointer border-0 p-0"
            [ngModel]="value()"
            (ngModelChange)="onNativeChange($event)"
            [attr.aria-label]="'Native color picker'"
          />
        </div>
      </div>
    </ng-template>
  `,
})
export class ColorPickerComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef);

  onDocumentClick(e: MouseEvent): void {
    if (this.appendTo() === 'self' && this._open() && !this._el.nativeElement.contains(e.target)) {
      this._open.set(false);
    }
  }

  readonly format = input<ColorFormat>('hex');
  readonly inline = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  readonly invalid = input(false, { transform: booleanAttribute });
  readonly appendTo = input<ColorPickerAppendTo>('self');
  readonly ariaLabel = input<string>('Pick color');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onChange = output<ColorPickerChangeEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();

  private readonly _open = signal(false);
  private readonly popoverRef = viewChild<PopoverComponent>('pop');

  readonly open = computed(() =>
    this.appendTo() === 'body' ? (this.popoverRef()?.visible() ?? false) : this._open(),
  );

  private readonly _value = signal('#000000');
  readonly value = this._value.asReadonly();

  readonly hexInput = this._value.asReadonly();

  readonly presetColors = PRESET_COLORS;

  readonly hostClass = computed(() => `relative inline-block ${this.styleClass()}`);

  private _onChange: (v: unknown) => void = () => {};
  private _onTouched: () => void = () => {};
  private _wasOpen = false;

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
    effect(() => {
      const nowOpen = this.open();
      if (nowOpen !== this._wasOpen) {
        this._wasOpen = nowOpen;
        if (nowOpen) this.onShow.emit();
        else this.onHide.emit();
      }
    });
  }

  togglePanel(event: Event): void {
    if (this.isDisabled()) return;
    if (this.appendTo() === 'body') {
      this.popoverRef()?.toggle(event);
    } else {
      this._open.update(v => !v);
    }
  }

  closePanel(): void {
    if (this.appendTo() === 'body') this.popoverRef()?.hide();
    else this._open.set(false);
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.closePanel();
  }

  selectPreset(color: string): void {
    this._setValue(color);
    this.closePanel();
  }

  onHexInput(hex: string): void {
    const normalized = hex.startsWith('#') ? hex : `#${hex}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      this._setValue(normalized.toUpperCase());
    }
  }

  onNativeChange(color: string): void {
    this._setValue(color.toUpperCase());
  }

  private _setValue(hex: string): void {
    this._value.set(hex);
    const formatted = formatColor(hex, this.format());
    this._onChange(formatted);
    this._onTouched();
    this.onChange.emit({ value: formatted });
  }

  writeValue(val: unknown): void { this._value.set(val ? parseColor(String(val)) : '#000000'); }
  registerOnChange(fn: (v: unknown) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
