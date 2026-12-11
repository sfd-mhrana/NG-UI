import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrganizationChartComponent } from './organizationchart.component';
import { TreeNode } from '../../interfaces/tree-node';

describe('OrganizationChartComponent', () => {
    let fixture: ComponentFixture<OrganizationChartComponent>;
    let component: OrganizationChartComponent;

    function tree(): TreeNode {
        return {
            label: 'CEO',
            children: [
                { label: 'CTO', children: [{ label: 'Dev' }] },
                { label: 'CFO' },
            ],
        };
    }

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [OrganizationChartComponent] });
        fixture = TestBed.createComponent(OrganizationChartComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', tree());
        fixture.detectChanges();
    });

    it('should show the empty message when there is no data', () => {
        fixture.componentRef.setInput('value', null);
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('No data');
    });

    it('should render the root node label', () => {
        expect(fixture.nativeElement.textContent).toContain('CEO');
    });

    it('should report hasChildren correctly', () => {
        const root = component.value()!;
        expect(component.hasChildren(root)).toBe(true);
        expect(component.hasChildren(root.children![1])).toBe(false);
    });

    it('should default to expanded unless explicitly collapsed', () => {
        const root = component.value()!;
        expect(component.isExpanded(root)).toBe(true);
    });

    it('should toggle a node collapsed/expanded and emit nodeExpand/nodeCollapse', () => {
        const root = component.value()!;
        const expands: TreeNode[] = [];
        const collapses: TreeNode[] = [];
        component.nodeExpand.subscribe((n) => expands.push(n));
        component.nodeCollapse.subscribe((n) => collapses.push(n));

        component.toggleNode(new Event('click'), root);
        expect(component.isExpanded(root)).toBe(false);
        expect(collapses).toEqual([root]);

        component.toggleNode(new Event('click'), root);
        expect(component.isExpanded(root)).toBe(true);
        expect(expands).toEqual([root]);
    });

    it('should select a node in single mode and emit nodeSelect/selectionChange', () => {
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const root = component.value()!;
        const selects: TreeNode[] = [];
        const changes: unknown[] = [];
        component.nodeSelect.subscribe((n) => selects.push(n));
        component.selectionChange.subscribe((v) => changes.push(v));

        component.onNodeClick(new Event('click'), root);

        expect(component.isSelected(root)).toBe(true);
        expect(selects).toEqual([root]);
        expect(changes).toEqual([root]);
    });

    it('should replace the single-mode selection rather than accumulate', () => {
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const root = component.value()!;
        const child = root.children![0];

        component.onNodeClick(new Event('click'), root);
        component.onNodeClick(new Event('click'), child);

        expect(component.isSelected(root)).toBe(false);
        expect(component.isSelected(child)).toBe(true);
    });

    it('should accumulate selections in multiple mode', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const root = component.value()!;
        const child = root.children![0];

        component.onNodeClick(new Event('click'), root);
        component.onNodeClick(new Event('click'), child);

        expect(component.isSelected(root)).toBe(true);
        expect(component.isSelected(child)).toBe(true);
    });

    it('should not select when there is no selectionMode', () => {
        const root = component.value()!;
        component.onNodeClick(new Event('click'), root);
        expect(component.isSelected(root)).toBe(false);
    });

    it('should not select a node marked non-selectable', () => {
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const node: TreeNode = { label: 'Locked', selectable: false };
        component.onNodeClick(new Event('click'), node);
        expect(component.isSelected(node)).toBe(false);
    });
});
