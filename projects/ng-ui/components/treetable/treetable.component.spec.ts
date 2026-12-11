import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TreeTableComponent, TreeTableService, TreeTableTogglerComponent, TreeTableNode, } from './treetable.component';
import { TreeNode } from '../../interfaces/tree-node';

describe('TreeTableService', () => {
    let service: TreeTableService;

    beforeEach(() => {
        service = new TreeTableService();
    });

    it('should toggle a node expanded/collapsed and track lastToggle', () => {
        const node: TreeNode = { label: 'Root' };
        service.toggle('k1', node);
        expect(service.isExpanded('k1')).toBe(true);
        expect(node.expanded).toBe(true);
        expect(service.lastToggle()).toEqual({ key: 'k1', node, expanded: true });

        service.toggle('k1', node);
        expect(service.isExpanded('k1')).toBe(false);
        expect(node.expanded).toBe(false);
    });

    it('should collapse on the first toggle a node that starts expanded via node.expanded', () => {
        const node: TreeNode = { label: 'Root', expanded: true };
        service.toggle('k1', node);
        expect(service.isExpanded('k1')).toBe(false);
        expect(node.expanded).toBe(false);
        expect(service.lastToggle()).toEqual({ key: 'k1', node, expanded: false });

        service.toggle('k1', node);
        expect(service.isExpanded('k1')).toBe(true);
        expect(node.expanded).toBe(true);
    });

    it('should replace the expanded set via setExpanded', () => {
        service.setExpanded(new Set(['a', 'b']));
        expect(service.isExpanded('a')).toBe(true);
        expect(service.isExpanded('b')).toBe(true);
    });
});

describe('TreeTableTogglerComponent', () => {
    it('should call TreeTableService.toggle with the row node key on click', () => {
        const service = new TreeTableService();
        vi.spyOn(service, 'toggle');

        TestBed.configureTestingModule({
            imports: [TreeTableTogglerComponent],
            providers: [{ provide: TreeTableService, useValue: service }],
        });
        const fixture = TestBed.createComponent(TreeTableTogglerComponent);
        const node: TreeNode = { label: 'Item' };
        const rowNode: TreeTableNode = { node, level: 0, leaf: false, expanded: false, visible: true };
        fixture.componentRef.setInput('rowNode', rowNode);
        fixture.detectChanges();

        const button: HTMLElement = fixture.nativeElement.querySelector('button');
        button.click();
        expect(service.toggle).toHaveBeenCalled();
    });

    it('should render a spacer with no button when the row is a leaf', () => {
        TestBed.configureTestingModule({ imports: [TreeTableTogglerComponent] });
        const fixture = TestBed.createComponent(TreeTableTogglerComponent);
        fixture.componentRef.setInput('rowNode', {
            node: { label: 'Leaf' },
            level: 0,
            leaf: true,
            expanded: false,
            visible: true,
        } as TreeTableNode);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button')).toBeFalsy();
    });
});

describe('TreeTableComponent', () => {
    let fixture: ComponentFixture<TreeTableComponent>;
    let component: TreeTableComponent;

    function buildValue(): TreeNode[] {
        return [
            {
                data: { name: 'Charlie', age: 40 },
                children: [{ data: { name: 'Zack', age: 12 } }],
            },
            { data: { name: 'Alice', age: 30 } },
            { data: { name: 'Bob', age: 25 } },
        ];
    }

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TreeTableComponent] });
        fixture = TestBed.createComponent(TreeTableComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', buildValue());
        fixture.detectChanges();
    });

    it('should flatten only root nodes when collapsed', () => {
        expect(component.flatRows().length).toBe(3);
    });

    it('should expand a row via toggleRow and emit onNodeExpand', () => {
        const expands: unknown[] = [];
        component.onNodeExpand.subscribe((e) => expands.push(e));
        const root = component.value()[0];
        component.toggleRow(root);
        fixture.detectChanges();

        expect(component.isRowExpanded(root)).toBe(true);
        expect(component.flatRows().length).toBe(4);
        expect(expands.length).toBe(1);
    });

    it('should sort ascending then descending then clear on repeated sort() calls', () => {
        component.sort('name');
        expect(component.sortField()).toBe('name');
        expect(component.sortOrder()).toBe(1);

        component.sort('name');
        expect(component.sortOrder()).toBe(-1);

        component.sort('name');
        expect(component.sortField()).toBeNull();
    });

    it('should filter roots via the global filter text', () => {
        fixture.componentRef.setInput('globalFilterFields', ['name']);
        fixture.detectChanges();
        component.filterGlobal('alice');
        expect(component.filteredRoots().map((n) => n.data as {
            name: string;
        }).map((d) => d.name)).toEqual(['Alice']);
    });

    it('should filter via a column filter with contains match mode', () => {
        component.filter('a', 'name', 'contains');
        const names = component.filteredRoots().map((n) => (n.data as {
            name: string;
        }).name);
        expect(names.sort()).toEqual(['Alice', 'Charlie']);
    });

    it('should clear a column filter via clearFilter', () => {
        component.filter('a', 'name', 'contains');
        component.clearFilter('name');
        expect(component.filters()).toEqual({});
    });

    it('should paginate root rows via handlePageChange', () => {
        fixture.componentRef.setInput('paginator', true);
        fixture.detectChanges();
        component.handlePageChange({ first: 1, rows: 1, page: 1, pageCount: 3 });
        expect(component.pagedRoots().length).toBe(1);
        expect(component.currentFirst()).toBe(1);
    });

    it('should select a single node and toggle it off on repeat (single mode)', () => {
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const node = component.value()[1];

        const selects: unknown[] = [];
        component.onNodeSelect.subscribe((e) => selects.push(e));

        component.toggleNodeSelection(node);
        expect(component.isSelected(node)).toBe(true);
        expect(selects.length).toBe(1);

        component.toggleNodeSelection(node);
        expect(component.isSelected(node)).toBe(false);
    });

    it('should propagate checkbox selection to descendants', () => {
        fixture.componentRef.setInput('selectionMode', 'checkbox');
        fixture.detectChanges();
        const root = component.value()[0];
        component.toggleNodeSelection(root);
        expect(component.isSelected(root)).toBe(true);
        expect(component.isSelected(root.children![0])).toBe(true);
    });

    it('should emit onLazyLoad on init and on sort/filter/page changes when lazy', () => {
        const lazyFixture = TestBed.createComponent(TreeTableComponent);
        lazyFixture.componentRef.setInput('value', buildValue());
        lazyFixture.componentRef.setInput('lazy', true);
        const events: unknown[] = [];
        lazyFixture.componentInstance.onLazyLoad.subscribe((e) => events.push(e));
        lazyFixture.detectChanges();

        expect(events.length).toBe(1);
        lazyFixture.componentInstance.sort('name');
        expect(events.length).toBe(2);
    });

    it('should compute effectiveTotalRecords from filtered roots when not lazy, or totalRecords when lazy', () => {
        expect(component.effectiveTotalRecords()).toBe(3);
        fixture.componentRef.setInput('lazy', true);
        fixture.componentRef.setInput('totalRecords', 99);
        fixture.detectChanges();
        expect(component.effectiveTotalRecords()).toBe(99);
    });

    it('should expandAll and collapseAll', () => {
        component.expandAll();
        expect(component.flatRows().length).toBe(4);
        component.collapseAll();
        expect(component.flatRows().length).toBe(3);
    });

    it('should set contextMenuSelection and emit onRowContextMenu', () => {
        const events: unknown[] = [];
        component.onRowContextMenu.subscribe((e) => events.push(e));
        const node = component.value()[0];
        component.onRowContextMenuHandler(new MouseEvent('contextmenu', { cancelable: true }), node);
        expect(component.contextMenuSelection()).toBe(node);
        expect(events.length).toBe(1);
    });
});
