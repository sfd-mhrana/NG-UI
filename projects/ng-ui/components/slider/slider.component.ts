import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type SliderOrientation = 'horizontal' | 'vertical';

export interface SliderChangeEvent {
  value?: number;
  values?: [number, number];
  originalEvent: Event;
}

@Component({
  selector: 'f-slider',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SliderComponent), multi: true }],
  host: { '[class]': 'hostClass()', '[style]': 'style()' },
  template: `
    <div
      #track
      [class]="trackClass()"
      (mousedown)="onTrackDown($event)"
    >
      <div [class]="rangeClass()" [style.left.%]="orientation() === 'horizontal' ? rangeStartPercent() : null" [style.width.%]="orientation() === 'horizontal' ? rangePercent() : null"
           [style.bottom.%]="orientation() === 'vertical' ? rangeStartPercent() : null" [style.height.%]="orientation() === 'vertical' ? rangePercent() : null"></div>

      @if (range()) {
        <div
          [class]="handleClass()"
          tabindex="0"
          role="slider"
          [attr.aria-valuemin]="min()"
          [attr.aria-valuemax]="max()"
          [attr.aria-valuenow]="start()"
          [attr.aria-orientation]="orientation()"
          [attr.aria-disabled]="isDisabled() || null"
          [style.left.%]="orientation() === 'horizontal' ? startPercent() : null"
          [style.bottom.%]="orientation() === 'vertical' ? startPercent() : null"
          (mousedown)="onHandleDown($event, 0)"
          (touchstart)="onHandleTouchStart($event, 0)"
          (keydown)="onKeydown($event, 0)"
        ></div>
      }
      <div
        [class]="handleClass()"
        tabindex="0"
        role="slider"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="end()"
        [attr.aria-orientation]="orientation()"
        [attr.aria-disabled]="isDisabled() || null"
        [style.left.%]="orientation() === 'horizontal' ? endPercent() : null"
        [style.bottom.%]="orientation() === 'vertical' ? endPercent() : null"
        (mousedown)="onHandleDown($event, 1)"
        (touchstart)="onHandleTouchStart($event, 1)"
        (keydown)="onKeydown($event, 1)"
      ></div>
    </div>
  `,
})
export class SliderComponent implements ControlValueAccessor {
  private readonly _track = viewChild<ElementRef<HTMLElement>>('track');

  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  readonly range = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly _formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this._formDisabled());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly orientation = input<SliderOrientation>('horizontal');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onChangeEvent = output<SliderChangeEvent>({ alias: 'onChange' });
  readonly onSlideEnd = output<SliderChangeEvent>();

  private readonly _start = signal(0);
  readonly start = this._start.asReadonly();
  private readonly _end = signal(0);
  readonly end = this._end.asReadonly();

  private _onChange: (v: number | [number, number]) => void = () => {};
  private _onTouched: () => void = () => {};
  private _dragIdx: 0 | 1 | null = null;

  readonly startPercent = computed(() => this.toPercent(this.start()));
  readonly endPercent = computed(() => this.toPercent(this.end()));
  readonly rangeStartPercent = computed(() => (this.range() ? this.startPercent() : 0));
  readonly rangePercent = computed(() => (this.range() ? this.endPercent() - this.startPercent() : this.endPercent()));

  readonly hostClass = computed(() => {
    const base = this.orientation() === 'vertical' ? 'inline-block h-48 px-2' : 'block w-full py-2';
    return `${base} ${this.styleClass()}`;
  });

  readonly trackClass = computed(() => {
    const dims = this.orientation() === 'vertical' ? 'relative w-1.5 h-full' : 'relative h-1.5 w-full';
    const state = this.isDisabled() ? 'opacity-60 pointer-events-none' : 'cursor-pointer';
    return `${dims} rounded-full bg-(--f-content-hover-background) ${state}`;
  });

  readonly rangeClass = computed(() => 'absolute rounded-full bg-primary');

  readonly handleClass = computed(() => {
    const center = this.orientation() === 'vertical' ? 'left-1/2 -translate-x-1/2' : 'top-1/2 -translate-y-1/2';
    return `absolute ${center} w-4 h-4 rounded-full bg-primary border-2 border-(--f-content-background) shadow cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-focus`;
  });

  private toPercent(v: number): number {
    const min = this.min();
    const max = this.max();
    return max === min ? 0 : ((v - min) / (max - min)) * 100;
  }

  private fromPointer(clientX: number, clientY: number): number {
    const rect = this._track()!.nativeElement.getBoundingClientRect();
    const pct = this.orientation() === 'vertical'
      ? Math.min(1, Math.max(0, (rect.bottom - clientY) / rect.height))
      : Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const raw = this.min() + pct * (this.max() - this.min());
    const stepped = Math.round(raw / this.step()) * this.step();
    return Math.min(this.max(), Math.max(this.min(), stepped));
  }

  onTrackDown(e: MouseEvent): void {
    if (this.isDisabled()) return;
    const value = this.fromPointer(e.clientX, e.clientY);
    if (this.range()) {
      const idx = Math.abs(value - this.start()) < Math.abs(value - this.end()) ? 0 : 1;
      this.setValue(idx, value, e);
      this.startDrag(idx);
    } else {
      this.setValue(1, value, e);
      this.startDrag(1);
    }
  }

  onHandleDown(e: MouseEvent, idx: 0 | 1): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    (e.currentTarget as HTMLElement).focus();
    this.startDrag(idx);
  }

  onHandleTouchStart(e: TouchEvent, idx: 0 | 1): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    this.startTouchDrag(idx);
  }

  onKeydown(e: KeyboardEvent, idx: 0 | 1): void {
    if (this.isDisabled()) return;
    const step = this.step();
    const current = idx === 0 ? this.start() : this.end();
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - step;
    else if (e.key === 'Home') next = this.min();
    else if (e.key === 'End') next = this.max();
    if (next === null) return;
    e.preventDefault();
    this.setValue(idx, Math.min(this.max(), Math.max(this.min(), next)), e);
    this._onTouched();
  }

  private startDrag(idx: 0 | 1): void {
    this._dragIdx = idx;
    const onMove = (ev: MouseEvent) => {
      if (this._dragIdx === null) return;
      this.setValue(this._dragIdx, this.fromPointer(ev.clientX, ev.clientY), ev);
    };
    const onUp = (ev: MouseEvent) => {
      if (this._dragIdx === null) return;
      this._dragIdx = null;
      this._onTouched();
      this.emitSlideEnd(ev);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  private startTouchDrag(idx: 0 | 1): void {
    this._dragIdx = idx;
    const onMove = (ev: TouchEvent) => {
      if (this._dragIdx === null || !ev.touches[0]) return;
      this.setValue(this._dragIdx, this.fromPointer(ev.touches[0].clientX, ev.touches[0].clientY), ev);
    };
    const onEnd = (ev: TouchEvent) => {
      if (this._dragIdx === null) return;
      this._dragIdx = null;
      this._onTouched();
      this.emitSlideEnd(ev);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };
    document.addEventListener('touchmove', onMove);
    document.addEventListener('touchend', onEnd);
  }

  private emitSlideEnd(originalEvent: Event): void {
    this.onSlideEnd.emit(
      this.range() ? { values: [this.start(), this.end()], originalEvent } : { value: this.end(), originalEvent },
    );
  }

  private setValue(idx: 0 | 1, value: number, originalEvent: Event): void {
    if (idx === 0) this._start.set(Math.min(value, this.end()));
    else this._end.set(this.range() ? Math.max(value, this.start()) : value);
    this._onChange(this.range() ? [this.start(), this.end()] : this.end());
    this.onChangeEvent.emit(
      this.range() ? { values: [this.start(), this.end()], originalEvent } : { value: this.end(), originalEvent },
    );
  }

  writeValue(v: number | [number, number] | null): void {
    if (Array.isArray(v)) {
      this._start.set(v[0] ?? this.min());
      this._end.set(v[1] ?? this.max());
    } else {
      this._end.set(v ?? this.min());
    }
  }
  registerOnChange(fn: (v: number | [number, number]) => void): void { this._onChange = fn; }
  registerOnTouched(fn: () => void): void { this._onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this._formDisabled.set(isDisabled); }
}
