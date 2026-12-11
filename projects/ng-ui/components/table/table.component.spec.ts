import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TableComponent } from './table.component';

interface Row {
    id: number;
    name: string;
    age: number;
}

describe('TableComponent', () => {
    let fixture: ComponentFixture<TableComponent>;
    let component: TableComponent;

    const rows: Row[] = [
        { id: 1, name: 'Charlie', age: 40 },
        { id: 2, name: 'Alice', age: 30 },
        { id: 3, name: 'Bob', age: 25 },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TableComponent] });
        fixture = TestBed.createComponent(TableComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', rows);
        fixture.detectChanges();
    });

    it('should sort ascending then descending then clear on repeated single-mode sort() calls', () => {
        component.sort('name');
        expect(component.sortField()).toBe('name');
        expect(component.sortOrder()).toBe(1);
        expect(component.sortedValue().map((r) => (r as Row).name)).toEqual(['Alice', 'Bob', 'Charlie']);

        component.sort('name');
        expect(component.sortOrder()).toBe(-1);

        component.sort('name');
        expect(component.sortField()).toBeNull();
    });

    it('should emit onSort with the resulting field/order', () => {
        const events: unknown[] = [];
        component.onSort.subscribe((e) => events.push(e));
        component.sort('age');
        expect(events).toEqual([{ sortField: 'age', sortOrder: 1 }]);
    });

    it('should build additive multiSortMeta in multiple sort mode', () => {
        fixture.componentRef.setInput('sortMode', 'multiple');
        fixture.detectChanges();
        component.sort('name');
        component.sort('age', { metaKey: true } as MouseEvent);
        expect(component.multiSortMeta()).toEqual([
            { field: 'name', order: 1 },
            { field: 'age', order: 1 },
        ]);
    });

    it('should filter rows via a column filter with contains match mode', () => {
        // Install the fake clock before scheduling the debounced timer — a
        // timer scheduled with the real clock isn't retroactively controlled
        // by installing the mock clock afterward.
        vi.useFakeTimers();
        try {
            component.filter('a', 'name', 'contains');
            vi.advanceTimersByTime(400);
        }
        finally {
            vi.useRealTimers();
        }
        expect(component.filteredValue().map((r) => (r as Row).name).sort()).toEqual(['Alice', 'Charlie']);
    });

    it('should filter rows via the global filter text', () => {
        component.filterGlobal('bob');
        vi.useFakeTimers();
        try {
            vi.advanceTimersByTime(400);
        }
        finally {
            vi.useRealTimers();
        }
        fixture.componentRef.setInput('globalFilterFields', ['name']);
        fixture.detectChanges();
        expect(component.filteredValue().map((r) => (r as Row).name)).toEqual(['Bob']);
    });

    it('should paginate rows via handlePageChange', () => {
        fixture.componentRef.setInput('paginator', true);
        fixture.detectChanges();
        component.handlePageChange({ first: 1, rows: 1, page: 1, pageCount: 3 });
        expect(component.pageRows().length).toBe(1);
        expect(component.currentFirst()).toBe(1);
    });

    it('should select a single row and toggle it off on repeat', () => {
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const selects: unknown[] = [];
        component.onRowSelect.subscribe((e) => selects.push(e));

        component.toggleRowSelection(rows[0]);
        expect(component.isSelected(rows[0])).toBe(true);
        expect(selects.length).toBe(1);

        component.toggleRowSelection(rows[0]);
        expect(component.isSelected(rows[0])).toBe(false);
    });

    it('should accumulate multiple row selections', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        component.toggleRowSelection(rows[0]);
        component.toggleRowSelection(rows[1]);
        expect(component.isSelected(rows[0])).toBe(true);
        expect(component.isSelected(rows[1])).toBe(true);
    });

    it('should select/deselect all rows via toggleAll', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const events: {
            checked: boolean;
        }[] = [];
        component.onSelectAllChange.subscribe((e) => events.push(e));

        component.toggleAll();
        expect(component.allSelected()).toBe(true);
        expect(events).toEqual([{ checked: true }]);

        component.toggleAll();
        expect(component.allSelected()).toBe(false);
    });

    it('should expand and collapse a row, respecting single expand mode', () => {
        fixture.componentRef.setInput('rowExpandMode', 'single');
        fixture.componentRef.setInput('dataKey', 'id');
        fixture.detectChanges();

        component.toggleRow(rows[0]);
        expect(component.isRowExpanded(rows[0])).toBe(true);

        component.toggleRow(rows[1]);
        expect(component.isRowExpanded(rows[0])).toBe(false);
        expect(component.isRowExpanded(rows[1])).toBe(true);
    });

    it('should emit onLazyLoad on init and on sort/filter/page changes when lazy', () => {
        const lazyFixture = TestBed.createComponent(TableComponent);
        lazyFixture.componentRef.setInput('value', rows);
        lazyFixture.componentRef.setInput('lazy', true);
        const events: unknown[] = [];
        lazyFixture.componentInstance.onLazyLoad.subscribe((e) => events.push(e));
        lazyFixture.detectChanges();

        expect(events.length).toBe(1);
        lazyFixture.componentInstance.sort('name');
        expect(events.length).toBe(2);
    });

    it('should clear sort/filter/selection state via clear()', () => {
        component.sort('name');
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        component.toggleRowSelection(rows[0]);

        component.clear();

        expect(component.sortField()).toBeNull();
        expect(component.filters()).toEqual({});
        expect(component.selection()).toEqual([]);
    });

    it('should compute effectiveTotalRecords from filtered length when not lazy', () => {
        expect(component.effectiveTotalRecords()).toBe(3);
    });

    it('should use totalRecords directly when lazy', () => {
        fixture.componentRef.setInput('lazy', true);
        fixture.componentRef.setInput('totalRecords', 42);
        fixture.detectChanges();
        expect(component.effectiveTotalRecords()).toBe(42);
    });
});
