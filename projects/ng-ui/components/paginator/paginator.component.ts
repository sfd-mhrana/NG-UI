import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  input,
  model,
  numberAttribute,
  output,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export interface PaginatorState {
  first: number;
  rows: number;
  page: number;
  pageCount: number;
}

@Component({
  selector: 'f-paginator',
  imports: [UiIconComponent, NgTemplateOutlet],
  host: { '[class]': 'hostClass()' },
  template: `
    @if (alwaysShow() || pageCount() > 1) {
      <div class="flex items-center justify-between py-3 px-1 text-sm text-(--f-text-muted-color) select-none gap-3 flex-wrap" role="navigation" [attr.aria-label]="ariaLabel()">
        <div class="flex items-center gap-2">
          @if (contentStartTpl()) {
            <ng-container [ngTemplateOutlet]="contentStartTpl()" [ngTemplateOutletContext]="{ $implicit: state() }" />
          }
          @if (rowsPerPageOptions().length > 0) {
            <span class="text-xs text-(--f-text-muted-color)">Rows:</span>
            <div class="relative">
              <select
                class="h-7 pl-2 pr-6 text-xs font-medium rounded-lg border border-(--f-content-border-color) bg-(--f-content-background) text-(--f-text-color) cursor-pointer hover:border-(--f-content-border-color) focus:outline-none focus-visible:ring-focus transition-colors duration-[var(--f-transition-duration)] appearance-none"
                [attr.aria-label]="rowsPerPageAriaLabel()"
                (change)="onRowsChange($any($event.target).value)"
              >
                @for (opt of rowsPerPageOptions(); track opt) {
                  <option [value]="opt" [selected]="opt === rows()">{{ opt }}</option>
                }
              </select>
              <ui-icon name="chevron-down" class="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-(--f-text-muted-color) text-[9px]"></ui-icon>
            </div>
          }
          @if (showCurrentPageReport()) {
            <span class="text-xs font-medium">{{ reportText() }}</span>
          }
        </div>
        <div class="flex items-center gap-0.5">
          @if (showFirstLastIcon()) {
            <button
              class="w-8 h-8 flex items-center justify-center rounded-lg text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-default disabled:opacity-30 disabled:pointer-events-none"
              [disabled]="currentPage() === 0" (click)="goTo(0)" [attr.aria-label]="firstPageAriaLabel()"
            ><ui-icon name="chevrons-left" class="text-xs"></ui-icon></button>
          }
          <button
            class="w-8 h-8 flex items-center justify-center rounded-lg text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-default disabled:opacity-30 disabled:pointer-events-none"
            [disabled]="currentPage() === 0" (click)="goTo(currentPage() - 1)" [attr.aria-label]="prevPageAriaLabel()"
          ><ui-icon name="chevron-left" class="text-xs"></ui-icon></button>
          @if (showPageLinks()) {
            @for (p of visiblePages(); track p) {
              <button [class]="pageClass(p)" (click)="goTo(p)" [attr.aria-current]="p === currentPage() ? 'page' : null" [attr.aria-label]="'Page ' + (p + 1)">{{ formatNumber(p + 1) }}</button>
            }
          }
          @if (showJumpToPageInput()) {
            <input
              type="number"
              class="w-14 h-8 text-xs text-center rounded-lg border border-(--f-content-border-color) bg-(--f-content-background) text-(--f-text-color) focus:outline-none focus-visible:ring-focus"
              [min]="1" [max]="pageCount()"
              [value]="currentPage() + 1"
              [attr.aria-label]="jumpToPageAriaLabel()"
              (change)="onJumpInput($any($event.target).value)"
            />
          }
          @if (showJumpToPageDropdown()) {
            <div class="relative">
              <select
                class="h-8 pl-2 pr-6 text-xs font-medium rounded-lg border border-(--f-content-border-color) bg-(--f-content-background) text-(--f-text-color) cursor-pointer focus:outline-none focus-visible:ring-focus appearance-none"
                [attr.aria-label]="jumpToPageAriaLabel()"
                (change)="onJumpDropdown($any($event.target).value)"
              >
                @for (p of pageOptions(); track p) {
                  <option [value]="p" [selected]="p === currentPage()">{{ formatNumber(p + 1) }}</option>
                }
              </select>
              <ui-icon name="chevron-down" class="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-(--f-text-muted-color) text-[9px]"></ui-icon>
            </div>
          }
          <button
            class="w-8 h-8 flex items-center justify-center rounded-lg text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-default disabled:opacity-30 disabled:pointer-events-none"
            [disabled]="currentPage() === pageCount() - 1" (click)="goTo(currentPage() + 1)" [attr.aria-label]="nextPageAriaLabel()"
          ><ui-icon name="chevron-right" class="text-xs"></ui-icon></button>
          @if (showFirstLastIcon()) {
            <button
              class="w-8 h-8 flex items-center justify-center rounded-lg text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] cursor-pointer disabled:cursor-default disabled:opacity-30 disabled:pointer-events-none"
              [disabled]="currentPage() === pageCount() - 1" (click)="goTo(pageCount() - 1)" [attr.aria-label]="lastPageAriaLabel()"
            ><ui-icon name="chevrons-right" class="text-xs"></ui-icon></button>
          }
          @if (contentEndTpl()) {
            <ng-container [ngTemplateOutlet]="contentEndTpl()" [ngTemplateOutletContext]="{ $implicit: state() }" />
          }
        </div>
      </div>
    }
  `,
})
export class PaginatorComponent {
  readonly first = model<number>(0);
  readonly rows = input<number>(10);
  readonly totalRecords = input<number>(0);
  readonly rowsPerPageOptions = input<number[]>([]);
  readonly showCurrentPageReport = input(true, { transform: booleanAttribute });
  readonly currentPageReportTemplate = input<string>('');
  readonly pageLinkSize = input(5, { transform: numberAttribute });
  readonly alwaysShow = input(true, { transform: booleanAttribute });
  readonly showFirstLastIcon = input(true, { transform: booleanAttribute });
  readonly showPageLinks = input(true, { transform: booleanAttribute });
  readonly showJumpToPageDropdown = input(false, { transform: booleanAttribute });
  readonly showJumpToPageInput = input(false, { transform: booleanAttribute });
  readonly locale = input<string>('');
  readonly styleClass = input<string>('');
  readonly ariaLabel = input<string>('Pagination');

  readonly onPageChange = output<PaginatorState>();

  readonly contentStartRef = contentChild<TemplateRef<{ $implicit: PaginatorState }>>('contentStart');
  readonly contentEndRef = contentChild<TemplateRef<{ $implicit: PaginatorState }>>('contentEnd');
  readonly fTemplates = contentChildren(FTemplateDirective);

  private namedTemplate(name: string): TemplateRef<{ $implicit: PaginatorState }> | null {
    return (this.fTemplates().find(t => t.fTemplate() === name)?.templateRef as TemplateRef<{ $implicit: PaginatorState }> | undefined) ?? null;
  }

  readonly contentStartTpl = computed(() => this.contentStartRef() ?? this.namedTemplate('contentStart'));
  readonly contentEndTpl = computed(() => this.contentEndRef() ?? this.namedTemplate('contentEnd'));

  readonly hostClass = computed(() => `block ${this.styleClass()}`);

  readonly currentPage = computed(() => Math.floor(this.first() / this.rows()));
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.totalRecords() / this.rows())));
  readonly pageOptions = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i));

  readonly state = computed<PaginatorState>(() => ({
    first: this.first(),
    rows: this.rows(),
    page: this.currentPage(),
    pageCount: this.pageCount(),
  }));

  formatNumber(n: number): string {
    const locale = this.locale();
    return locale ? n.toLocaleString(locale) : String(n);
  }

  readonly reportText = computed(() => {
    const first = this.first() + 1;
    const last = Math.min(this.first() + this.rows(), this.totalRecords());
    const totalRecords = this.totalRecords();
    const template = this.currentPageReportTemplate();
    if (!template) return `Showing ${first}–${last} of ${totalRecords}`;
    return template
      .replace(/\{first\}/g, this.formatNumber(first))
      .replace(/\{last\}/g, this.formatNumber(last))
      .replace(/\{totalRecords\}/g, this.formatNumber(totalRecords))
      .replace(/\{rows\}/g, this.formatNumber(this.rows()))
      .replace(/\{currentPage\}/g, this.formatNumber(this.currentPage() + 1))
      .replace(/\{totalPages\}/g, this.formatNumber(this.pageCount()));
  });

  readonly visiblePages = computed(() => {
    const cur = this.currentPage();
    const total = this.pageCount();
    const size = Math.max(1, this.pageLinkSize());
    const half = Math.floor(size / 2);
    let start = Math.max(0, cur - half);
    const end = Math.min(total - 1, start + size - 1);
    start = Math.max(0, end - size + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  readonly rowsPerPageAriaLabel = computed(() => 'Rows per page');
  readonly firstPageAriaLabel = computed(() => 'Go to first page');
  readonly prevPageAriaLabel = computed(() => 'Go to previous page');
  readonly nextPageAriaLabel = computed(() => 'Go to next page');
  readonly lastPageAriaLabel = computed(() => 'Go to last page');
  readonly jumpToPageAriaLabel = computed(() => 'Jump to page');

  pageClass(p: number): string {
    return p === this.currentPage()
      ? 'w-8 h-8 rounded-lg text-xs font-semibold bg-(--f-highlight-background) text-(--f-highlight-color) shadow-sm flex items-center justify-center cursor-pointer'
      : 'w-8 h-8 rounded-lg text-xs font-medium text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] flex items-center justify-center cursor-pointer';
  }

  goTo(page: number): void {
    const clamped = Math.min(Math.max(0, page), this.pageCount() - 1);
    const rows = this.rows();
    this.first.set(clamped * rows);
    this.onPageChange.emit({ first: clamped * rows, rows, page: clamped, pageCount: this.pageCount() });
  }

  onJumpInput(value: string): void {
    const page = Number(value) - 1;
    if (!Number.isNaN(page)) this.goTo(page);
  }

  onJumpDropdown(value: string): void {
    const page = Number(value);
    if (!Number.isNaN(page)) this.goTo(page);
  }

  onRowsChange(value: string): void {
    const newRows = Number(value);
    const newPageCount = Math.max(1, Math.ceil(this.totalRecords() / newRows));
    this.first.set(0);
    this.onPageChange.emit({ first: 0, rows: newRows, page: 0, pageCount: newPageCount });
  }
}
