import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaginatorComponent } from './paginator.component';

describe('PaginatorComponent', () => {
  let fixture: ComponentFixture<PaginatorComponent>;
  let component: PaginatorComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PaginatorComponent] });
    fixture = TestBed.createComponent(PaginatorComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('totalRecords', 95);
    fixture.componentRef.setInput('rows', 10);
    fixture.detectChanges();
  });

  it('should compute the current page and page count', () => {
    expect(component.currentPage()).toBe(0);
    expect(component.pageCount()).toBe(10);
  });

  it('should navigate to a page, update first, and emit onPageChange', () => {
    const events: unknown[] = [];
    component.onPageChange.subscribe((e) => events.push(e));

    component.goTo(2);

    expect(component.first()).toBe(20);
    expect(component.currentPage()).toBe(2);
    expect(events).toEqual([{ first: 20, rows: 10, page: 2, pageCount: 10 }]);
  });

  it('should clamp navigation within [0, pageCount - 1]', () => {
    component.goTo(-5);
    expect(component.currentPage()).toBe(0);
    component.goTo(999);
    expect(component.currentPage()).toBe(9);
  });

  it('should format the current-page report using the default template', () => {
    component.goTo(1);
    fixture.detectChanges();
    expect(component.reportText()).toBe('Showing 11–20 of 95');
  });

  it('should format the current-page report using a custom template', () => {
    fixture.componentRef.setInput('currentPageReportTemplate', 'Page {currentPage} of {totalPages}');
    fixture.detectChanges();
    expect(component.reportText()).toBe('Page 1 of 10');
  });

  it('should update rows and reset to the first page via the rows-per-page select', () => {
    fixture.componentRef.setInput('rowsPerPageOptions', [10, 25, 50]);
    fixture.detectChanges();
    const events: unknown[] = [];
    component.onPageChange.subscribe((e) => events.push(e));

    component.onRowsChange('25');

    expect(component.first()).toBe(0);
    expect(events).toEqual([{ first: 0, rows: 25, page: 0, pageCount: 4 }]);
  });

  it('should jump to a page via the numeric input', () => {
    component.onJumpInput('3');
    expect(component.currentPage()).toBe(2);
  });

  it('should compute a windowed set of visible page links', () => {
    fixture.componentRef.setInput('pageLinkSize', 3);
    fixture.detectChanges();
    component.goTo(5);
    expect(component.visiblePages().length).toBe(3);
    expect(component.visiblePages()).toContain(5);
  });

  it('should not render when there is only one page and alwaysShow is false', () => {
    fixture.componentRef.setInput('totalRecords', 5);
    fixture.componentRef.setInput('alwaysShow', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="navigation"]')).toBeNull();
  });
});
