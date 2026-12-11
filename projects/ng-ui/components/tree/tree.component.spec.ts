import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TreeComponent } from './tree.component';
import { TreeNode } from '../../interfaces/tree-node';

describe('TreeComponent', () => {
    let fixture: ComponentFixture<TreeComponent>;
    let component: TreeComponent;

    function buildNodes(): TreeNode[] {
        return [
            {
                label: 'Documents',
                children: [
                    { label: 'Work', children: [{ label: 'Report.docx' }] },
                    { label: 'Personal.txt' },
                ],
            },
            { label: 'Photos', children: [{ label: 'Vacation.jpg' }] },
        ];
    }

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TreeComponent] });
        fixture = TestBed.createComponent(TreeComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', buildNodes());
        fixture.detectChanges();
    });

    it('should flatten only root nodes when nothing is expanded', () => {
        expect(component.flatNodes().length).toBe(2);
        expect(component.flatNodes().map((r) => r.node.label)).toEqual(['Documents', 'Photos']);
    });

    it('should expand a node to reveal its children', () => {
        const key = component.flatNodes()[0].key;
        component.setNodeChildren(key, component.flatNodes()[0].node.children!);
        component.toggleExpand(new Event('click'), key);
        expect(component.isExpanded(key)).toBe(true);
        expect(component.flatNodes().map((r) => r.node.label)).toEqual(['Documents', 'Work', 'Personal.txt', 'Photos']);
    });

    it('should filter nodes and expand ancestor paths of matches', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
        input.value = 'report';
        input.dispatchEvent(new Event('input'));
        expect(component.flatNodes().map((r) => r.node.label)).toContain('Report.docx');
        expect(component.flatNodes().map((r) => r.node.label)).not.toContain('Photos');
    });

    it('should clear the filter via clearFilter()', () => {
        component['_filterText'].set('vacation');
        component.clearFilter();
        expect(component.filterText()).toBe('');
    });

    it('should select a single node and toggle it off on repeat click (single mode)', () => {
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const row = component.flatNodes()[0];

        const selects: TreeNode[] = [];
        component.nodeSelect.subscribe((n) => selects.push(n));

        component.onNodeClick(row);
        expect(component.isSelected(row.key)).toBe(true);
        expect(selects.length).toBe(1);

        component.onNodeClick(row);
        expect(component.isSelected(row.key)).toBe(false);
    });

    it('should accumulate selections in multiple mode', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const [first, second] = component.flatNodes();
        component.onNodeClick(first);
        component.onNodeClick(second);
        expect(component.isSelected(first.key)).toBe(true);
        expect(component.isSelected(second.key)).toBe(true);
    });

    it('should propagate checkbox selection down to descendants and mark partial state on ancestors', () => {
        fixture.componentRef.setInput('selectionMode', 'checkbox');
        const documentsKey = component.flatNodes()[0].key;
        component.toggleExpand(new Event('click'), documentsKey);
        fixture.detectChanges();

        const workKey = component.flatNodes().find((r) => r.node.label === 'Work')!.key;
        component.toggleExpand(new Event('click'), workKey);
        fixture.detectChanges();

        const workRow = component.flatNodes().find((r) => r.node.label === 'Work')!;
        component.onNodeClick(workRow);

        expect(component.isSelected(workRow.key)).toBe(true);
        const reportRow = component.flatNodes().find((r) => r.node.label === 'Report.docx')!;
        expect(component.isSelected(reportRow.key)).toBe(true);
        expect(component.isPartial(documentsKey)).toBe(true);
    });

    it('should emit selectionChange with the currently selected nodes', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const events: TreeNode[][] = [];
        component.selectionChange.subscribe((nodes) => events.push(nodes));
        component.onNodeClick(component.flatNodes()[0]);
        expect(events[events.length - 1].length).toBe(1);
    });

    it('should navigate focus with ArrowDown/ArrowUp via onRowKeyDown', () => {
        const rows = component.flatNodes();
        component.onRowKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }), rows[0]);
        expect(component.focusedKey()).toBe(rows[1].key);

        component.onRowKeyDown(new KeyboardEvent('keydown', { key: 'ArrowUp' }), rows[1]);
        expect(component.focusedKey()).toBe(rows[0].key);
    });

    it('should expand a collapsed node via ArrowRight and collapse it via ArrowLeft', () => {
        const row = component.flatNodes()[0];
        component.onRowKeyDown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), row);
        expect(component.isExpanded(row.key)).toBe(true);

        component.onRowKeyDown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }), row);
        expect(component.isExpanded(row.key)).toBe(false);
    });

    it('should focus first/last row via Home/End', () => {
        const rows = component.flatNodes();
        component.onRowKeyDown(new KeyboardEvent('keydown', { key: 'End' }), rows[0]);
        expect(component.focusedKey()).toBe(rows[rows.length - 1].key);

        component.onRowKeyDown(new KeyboardEvent('keydown', { key: 'Home' }), rows[rows.length - 1]);
        expect(component.focusedKey()).toBe(rows[0].key);
    });

    it('should ignore row interaction while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.componentRef.setInput('selectionMode', 'single');
        fixture.detectChanges();
        const row = component.flatNodes()[0];
        component.onNodeClick(row);
        expect(component.isSelected(row.key)).toBe(false);
    });

    it('should refresh flatNodes when refresh() is called after mutating node children directly', () => {
        const before = component.flatNodes().length;
        component.value()[0].children!.push({ label: 'New Folder' });
        component.refresh();
        expect(component.flatNodes().length).toBe(before);
    });

    it('should enable drag only when dragdropScope is set and not disabled', () => {
        const row = component.flatNodes()[0];
        expect(component.dragEnabled(row)).toBe(false);
        fixture.componentRef.setInput('dragdropScope', 'tree');
        fixture.detectChanges();
        expect(component.dragEnabled(row)).toBe(true);
    });
});
