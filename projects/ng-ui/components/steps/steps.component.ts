import { booleanAttribute, Component, ElementRef, input, model, output, viewChildren } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { MenuItem } from '../../interfaces/menu-item';

export type StepsMenuItem = MenuItem;

@Component({
  selector: 'f-steps',
  imports: [UiIconComponent],
  host: { class: 'block w-full' },
  template: `
    @if (orientation() === 'vertical') {
      <div role="tablist" [attr.aria-label]="ariaLabel()" [class]="'flex flex-col items-start w-full ' + styleClass()" [style]="style()">
        @for (item of model(); track $index; let i = $index; let last = $last) {
          <div class="flex items-start w-full" [class.pb-1]="!last">
            <div class="flex flex-col items-center">
              <button
                #stepBtn
                type="button"
                role="tab"
                class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-[var(--f-transition-duration)] ring-2 ring-offset-2 focus:outline-none focus-visible:ring-focus shrink-0"
                [class]="stepCircleClass(item, i)"
                [disabled]="isStepDisabled(item, i)"
                [attr.aria-selected]="i === activeIndex() ? 'true' : 'false'"
                [attr.aria-disabled]="item.disabled ? true : null"
                [attr.tabindex]="i === activeIndex() ? 0 : -1"
                (click)="onStepClick($event, i, item)"
                (keydown)="onKeydown($event, i)"
              >
                @if (i < activeIndex()) {
                  <ui-icon name="check" class="text-[10px]"></ui-icon>
                } @else {
                  {{ i + 1 }}
                }
              </button>
              @if (!last) {
                <div class="w-[1.5px] flex-1 min-h-[24px] my-1 rounded-full transition-all duration-[var(--f-transition-duration)]" [class]="i < activeIndex() ? 'bg-primary' : 'bg-(--f-content-border-color)'"></div>
              }
            </div>
            @if (item.label) {
              <span class="text-xs leading-tight ml-3 mt-1.5 transition-all duration-[var(--f-transition-duration)]"
                [class]="i === activeIndex() ? 'font-semibold text-primary' : i < activeIndex() ? 'font-medium text-(--f-text-muted-color)' : 'text-(--f-text-muted-color)'">
                {{ item.label }}
              </span>
            }
          </div>
        }
      </div>
    } @else {
      <div role="tablist" [attr.aria-label]="ariaLabel()" [class]="'flex items-start w-full ' + styleClass()" [style]="style()">
        @for (item of model(); track $index; let i = $index; let last = $last) {
          <div class="flex items-start min-w-0" [class.flex-1]="!last">
            <div class="flex flex-col items-center gap-2 min-w-0">
              <button
                #stepBtn
                type="button"
                role="tab"
                class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-[var(--f-transition-duration)] ring-2 ring-offset-2 focus:outline-none focus-visible:ring-focus shrink-0"
                [class]="stepCircleClass(item, i)"
                [disabled]="isStepDisabled(item, i)"
                [attr.aria-selected]="i === activeIndex() ? 'true' : 'false'"
                [attr.aria-disabled]="item.disabled ? true : null"
                [attr.tabindex]="i === activeIndex() ? 0 : -1"
                (click)="onStepClick($event, i, item)"
                (keydown)="onKeydown($event, i)"
              >
                @if (i < activeIndex()) {
                  <ui-icon name="check" class="text-[10px]"></ui-icon>
                } @else {
                  {{ i + 1 }}
                }
              </button>
              @if (item.label) {
                <span class="text-xs transition-all duration-[var(--f-transition-duration)] leading-tight text-center max-w-[120px] break-words"
                  [class]="i === activeIndex() ? 'font-semibold text-primary' : i < activeIndex() ? 'font-medium text-(--f-text-muted-color)' : 'text-(--f-text-muted-color)'">
                  {{ item.label }}
                </span>
              }
            </div>
            @if (!last) {
              <div class="flex-1 h-[1.5px] mx-3 mt-[15px] rounded-full transition-all duration-[var(--f-transition-duration)]" [class]="i < activeIndex() ? 'bg-primary' : 'bg-(--f-content-border-color)'"></div>
            }
          </div>
        }
      </div>
    }
  `,
})
export class StepsComponent {
  readonly model = input<MenuItem[]>([]);
  readonly activeIndex = model<number>(0);
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly linear = input(false, { transform: booleanAttribute });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly ariaLabel = input<string>('Steps');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onChange = output<number>();

  private readonly stepButtons = viewChildren<ElementRef<HTMLButtonElement>>('stepBtn');

  isStepDisabled(item: MenuItem, i: number): boolean {
    if (item.disabled) return true;
    if (this.readonly()) return true;
    if (this.linear() && i > this.activeIndex()) return true;
    return false;
  }

  stepCircleClass(item: MenuItem, i: number): string {
    const interactive = !this.isStepDisabled(item, i);
    if (i < this.activeIndex()) return `bg-primary text-primary-contrast ring-primary/20 ${interactive ? 'cursor-pointer hover:bg-primary-emphasis' : 'cursor-default'}`;
    if (i === this.activeIndex()) return 'bg-primary text-primary-contrast ring-primary/30 shadow-sm';
    return `bg-(--f-content-background) text-(--f-text-muted-color) border border-(--f-content-border-color) ring-transparent ${interactive ? 'cursor-pointer hover:border-primary/50' : 'cursor-default'}`;
  }

  onStepClick(_e: Event, i: number, item: MenuItem): void {
    if (this.isStepDisabled(item, i)) return;
    this.activeIndex.set(i);
    this.onChange.emit(i);
  }

  onKeydown(e: KeyboardEvent, i: number): void {
    const items = this.model();
    if (!items.length) return;
    const forwardKey = this.orientation() === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    const backwardKey = this.orientation() === 'vertical' ? 'ArrowUp' : 'ArrowLeft';

    let next: number | null = null;
    if (e.key === forwardKey) next = (i + 1) % items.length;
    else if (e.key === backwardKey) next = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;

    if (next === null) return;
    e.preventDefault();
    this.stepButtons()[next]?.nativeElement.focus();
  }
}
