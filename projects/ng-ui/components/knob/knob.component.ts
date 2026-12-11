import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

@Component({
  selector: 'f-knob',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => KnobComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
      class="select-none focus:outline-none focus-visible:ring-focus rounded-full"
      [class.cursor-pointer]="!isDisabled() && !readonly()"
      [class.opacity-60]="isDisabled()"
      [attr.tabindex]="isDisabled() ? null : 0"
      role="slider"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="value()"
      [attr.aria-valuetext]="displayValue()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-readonly]="readonly() ? 'true' : null"
      [attr.aria-disabled]="isDisabled() ? 'true' : null"
      (mousedown)="onDown($event)"
      (keydown)="onKeydown($event)"
    >
      <circle
        [attr.cx]="size() / 2" [attr.cy]="size() / 2" [attr.r]="radius()"
        fill="none" [attr.stroke]="rangeColor()" [attr.stroke-width]="strokeWidth()"
      />
      <circle
        [attr.cx]="size() / 2" [attr.cy]="size() / 2" [attr.r]="radius()"
        fill="none" [attr.stroke]="valueColor()" [attr.stroke-width]="strokeWidth()"
        stroke-linecap="round"
        [attr.stroke-dasharray]="circumference()"
        [attr.stroke-dashoffset]="dashOffset()"
        [attr.transform]="'rotate(-90 ' + size() / 2 + ' ' + size() / 2 + ')'"
      />
      @if (showValue()) {
        <text
          [attr.x]="size() / 2" [attr.y]="size() / 2"
          text-anchor="middle" dominant-baseline="middle"
          class="text-sm font-semibold" [attr.fill]="textColor()"
        >{{ displayValue() }}</text>
      }
    </svg>
  `,
})
export class KnobComponent implements ControlValueAccessor {
  private readonly _el = inject(ElementRef<HTMLElement>);

  readonly size = input<number>(100);
  readonly min = input<number>(0);
  readonly max = input<number>(100);
  readonly step = input<number>(1);
  readonly strokeWidth = input<number>(10);
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly readonly = input(false, { transform: booleanAttribute });
  readonly valueColor = input<string>('var(--color-primary)');
  readonly rangeColor = input<string>('var(--f-content-hover-background)');
  readonly textColor = input<string>('var(--f-text-color)');
  readonly valueTemplate = input<string>('{value}');
  readonly ariaLabel = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly hostClass = computed(() => `inline-block ${this.styleClass()}`);

  private readonly _value = signal(0);
  readonly value = this._value.asReadonly();

  private _onChange: (v: number) => void = () => {};
  private _onTouched: () => void = () => {};

  readonly radius = computed(() => this.size() / 2 - this.strokeWidth());
  readonly circumference = computed(() => 2 * Math.PI * this.radius());

  readonly dashOffset = computed(() => {
    const pct = (this.value() - this.min()) / (this.max() - this.min());
    return this.circumference() * (1 - pct);
  });

  readonly displayValue = computed(() => this.valueTemplate().replace('{value}', String(this.value())));

  onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const step = this.step();
    const current = this.value();
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - step;
    else if (e.key === 'PageUp') next = current + step * 10;
    else if (e.key === 'PageDown') next = current - step * 10;
    else if (e.key === 'Home') next = this.min();
    else if (e.key === 'End') next = this.max();
    if (next === null) return;
    e.preventDefault();
    this.setValue(next);
    this._onTouched();
  }

  onDown(e: MouseEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    this.updateFromEvent(e);
    const onMove = (ev: MouseEvent) => this.updateFromEvent(ev);
    const onUp = () => {
      this._onTouched();
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  private updateFromEvent(e: MouseEvent): void {
    const rect = this._el.nativeElement.querySelector('svg')!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let angle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360;
    const pct = angle / 360;
    const raw = this.min() + pct * (this.max() - this.min());
    const stepped = Math.round(raw / this.step()) * this.step();
    this.setValue(stepped);
  }

  private setValue(next: number): void {
    const clamped = Math.min(this.max(), Math.max(this.min(), next));
    this._value.set(clamped);
    this._onChange(clamped);
  }

  writeValue(v: number): void { this._value.set(v ?? this.min()); }
  registerOnChange(fn: (v: number) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
