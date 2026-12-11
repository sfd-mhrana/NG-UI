import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DataViewComponent } from './dataview.component';

interface Row {
  id: number;
  name: string;
}

describe('DataViewComponent', () => {
  let fixture: ComponentFixture<DataViewComponent<Row>>;
  let component: DataViewComponent<Row>;

  const rows: Row[] = [
    { id: 3, name: 'Charlie' },
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataViewComponent] });
    fixture = TestBed.createComponent(DataViewComponent<Row>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('value', rows);
    fixture.detectChanges();
  });

  it('should show an empty state when there is no data', () => {
    fixture.componentRef.setInput('value', []);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No records found');
  });

  it('should show a loading indicator when loading is true', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading data...');
  });

  it('should sort by the given field and order', () => {
    fixture.componentRef.setInput('sortField', 'name');
    fixture.componentRef.setInput('sortOrder', 1);
    fixture.detectChanges();
    expect(component.sortedValue().map((r) => r.name)).toEqual(['Alice', 'Bob', 'Charlie']);
  });

  it('should not sort while lazy loading is enabled (server sorts instead)', () => {
    fixture.componentRef.setInput('sortField', 'name');
    fixture.componentRef.setInput('lazy', true);
    fixture.detectChanges();
    expect(component.sortedValue().map((r) => r.name)).toEqual(['Charlie', 'Alice', 'Bob']);
  });

  it('should slice the displayed value according to the paginator state', () => {
    fixture.componentRef.setInput('paginator', true);
    fixture.componentRef.setInput('rows', 2);
    fixture.detectChanges();
    expect(component.displayedValue().length).toBe(2);

    component.handlePageChange({ first: 2, rows: 2, page: 1, pageCount: 2 });
    fixture.detectChanges();
    expect(component.displayedValue().length).toBe(1);
    expect(component.first()).toBe(2);
  });

  it('should emit onPageChange when the page changes', () => {
    const events: unknown[] = [];
    component.onPageChange.subscribe((e) => events.push(e));
    component.handlePageChange({ first: 2, rows: 2, page: 1, pageCount: 2 });
    expect(events.length).toBe(1);
  });

  it('should emit onLazyLoad when lazy mode is enabled', () => {
    const events: unknown[] = [];
    component.onLazyLoad.subscribe((e) => events.push(e));
    fixture.componentRef.setInput('lazy', true);
    fixture.detectChanges();
    expect(events.length).toBeGreaterThan(0);
  });

  it('should switch between list and grid layout via the toggle buttons', () => {
    const toggles = fixture.nativeElement.querySelectorAll('button');
    toggles[1].click();
    fixture.detectChanges();
    expect(component.layout()).toBe('grid');
  });

  it('should fall back total records to the value length when totalRecords is not provided', () => {
    expect(component.effectiveTotalRecords()).toBe(3);
  });
});
