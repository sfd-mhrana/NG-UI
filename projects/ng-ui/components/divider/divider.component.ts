import { Component, computed, input } from '@angular/core';

export type DividerLayout = 'horizontal' | 'vertical';
export type DividerType = 'solid' | 'dashed' | 'dotted';
export type DividerAlign = 'left' | 'center' | 'right' | 'top' | 'bottom';

@Component({
  selector: 'f-divider',
  host: {
    role: 'separator',
    '[class]': 'hostClass()',
    '[attr.aria-orientation]': 'layout()',
  },
  template: `
    @if (layout() === 'vertical') {
      <div class="inline-flex flex-col items-center self-stretch mx-3">
        <div [class]="segmentClass() + ' ' + beforeClass()"></div>
        <span class="empty:hidden py-1 text-xs text-(--f-text-muted-color) whitespace-nowrap"><ng-content /></span>
        <div [class]="segmentClass() + ' ' + afterClass()"></div>
      </div>
    } @else {
      <div class="flex items-center w-full my-4">
        <div [class]="segmentClass() + ' ' + beforeClass()"></div>
        <span class="empty:hidden px-3 text-xs text-(--f-text-muted-color) whitespace-nowrap"><ng-content /></span>
        <div [class]="segmentClass() + ' ' + afterClass()"></div>
      </div>
    }
  `,
})
export class DividerComponent {
  readonly layout = input<DividerLayout>('horizontal');
  readonly type = input<DividerType>('solid');
  readonly align = input<DividerAlign>('center');
  readonly styleClass = input<string>('');

  readonly hostClass = computed(() => `block ${this.styleClass()}`);

  readonly segmentClass = computed(() => {
    const typeMap: Record<DividerType, string> = { solid: 'border-solid', dashed: 'border-dashed', dotted: 'border-dotted' };
    const borderSide = this.layout() === 'vertical' ? 'border-l' : 'border-t';
    return `${borderSide} ${typeMap[this.type()] ?? 'border-solid'} border-(--f-content-border-color)`;
  });

  readonly beforeClass = computed(() => {
    const align = this.align();
    if (this.layout() === 'vertical') return align === 'top' ? 'flex-none h-8' : 'flex-1';
    return align === 'left' ? 'flex-none w-8' : 'flex-1';
  });

  readonly afterClass = computed(() => {
    const align = this.align();
    if (this.layout() === 'vertical') return align === 'bottom' ? 'flex-none h-8' : 'flex-1';
    return align === 'right' ? 'flex-none w-8' : 'flex-1';
  });
}
