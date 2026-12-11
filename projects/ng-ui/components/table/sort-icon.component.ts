import { Component, computed, Directive, inject, input } from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { TreeTableComponent } from '../treetable/treetable.component';
import { TableComponent } from './table.component';

interface SortableTableLike {
  sortMode(): 'single' | 'multiple';
  sortField(): string | null;
  sortOrder(): number;
  multiSortMeta(): { field: string; order: number }[];
  sort(field: string, event?: MouseEvent): void;
}

function injectSortableTable(): SortableTableLike | null {
  return (
    inject(TableComponent, { optional: true }) ??
    inject(TreeTableComponent, { optional: true })
  );
}

@Directive({
  selector: '[fSortableColumn]',
  host: {
    class:
      'cursor-pointer select-none hover:bg-(--f-content-hover-background) transition-colors',
    role: 'columnheader',
    tabindex: '0',
    '[attr.aria-sort]': 'ariaSort()',
    '(click)': 'onClick($event)',
    '(keydown.enter)': 'onKeydown($event)',
    '(keydown.space)': 'onKeydown($event)',
  },
})
export class SortableColumnDirective {
  readonly fSortableColumn = input<string>('');
  private readonly table = injectSortableTable();

  readonly ariaSort = computed<'ascending' | 'descending' | 'none'>(() => {
    const field = this.fSortableColumn();
    if (!field || !this.table) return 'none';
    if (this.table.sortMode() === 'multiple') {
      const meta = this.table.multiSortMeta().find((m) => m.field === field);
      return meta ? (meta.order === 1 ? 'ascending' : 'descending') : 'none';
    }
    if (this.table.sortField() !== field) return 'none';
    return this.table.sortOrder() === 1 ? 'ascending' : 'descending';
  });

  onClick(event: MouseEvent): void {
    const field = this.fSortableColumn();
    if (field) this.table?.sort(field, event);
  }

  onKeydown(event: Event): void {
    event.preventDefault();
    const field = this.fSortableColumn();
    if (field) this.table?.sort(field);
  }
}

@Component({
  selector: 'f-sorticon',
  imports: [UiIconComponent],
  template: `
    <span class="inline-flex items-center gap-0.5 ml-1">
      <span class="inline-flex flex-col leading-none">
        <ui-icon
          name="chevron-up"
          [class]="
            'h-[10px] w-[10px] ' +
            (direction() === 1 ? 'opacity-100 text-primary' : 'opacity-40')
          "
        ></ui-icon>
        <ui-icon
          name="chevron-down"
          [class]="
            'h-[10px] w-[10px] ' +
            (direction() === -1 ? 'opacity-100 text-primary' : 'opacity-40')
          "
        ></ui-icon>
      </span>
      @if (priority() !== null) {
        <sup class="text-[9px] font-semibold text-primary">{{
          priority()
        }}</sup>
      }
    </span>
  `,
})
export class SortIconComponent {
  readonly field = input<string>('');
  private readonly table = injectSortableTable();

  readonly direction = computed(() => {
    if (!this.table) return 0;
    if (this.table.sortMode() === 'multiple') {
      return (
        this.table.multiSortMeta().find((m) => m.field === this.field())
          ?.order ?? 0
      );
    }
    return this.table.sortField() === this.field() ? this.table.sortOrder() : 0;
  });

  readonly priority = computed<number | null>(() => {
    if (!this.table || this.table.sortMode() !== 'multiple') return null;
    const meta = this.table.multiSortMeta();
    if (meta.length < 2) return null;
    const idx = meta.findIndex((m) => m.field === this.field());
    return idx > -1 ? idx + 1 : null;
  });
}
