import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TreeSelectComponent } from './treeselect.component';
import { TreeNode } from '../../interfaces/tree-node';

describe('TreeSelectComponent', () => {
    let fixture: ComponentFixture<TreeSelectComponent>;
    let component: TreeSelectComponent;

    function buildOptions(): TreeNode[] {
        return [
            { label: 'Fruits', children: [{ label: 'Apple' }, { label: 'Banana' }] },
            { label: 'Vegetables', children: [{ label: 'Carrot' }] },
        ];
    }

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TreeSelectComponent] });
        fixture = TestBed.createComponent(TreeSelectComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('options', buildOptions());
        fixture.detectChanges();
    });

    it('should create closed by default', () => {
        expect(component.open()).toBe(false);
    });

    it('should toggle open/closed via toggleOpen()', () => {
        component.toggleOpen();
        expect(component.open()).toBe(true);
        component.toggleOpen();
        expect(component.open()).toBe(false);
    });

    it('should not open when disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.toggleOpen();
        expect(component.open()).toBe(false);
    });

    it('should only show top-level rows until a parent is expanded', () => {
        expect(component.visibleFlatNodes().map((r) => r.node.label)).toEqual(['Fruits', 'Vegetables']);
    });

    it('should expand a parent to reveal its children', () => {
        const key = component.flatNodes()[0].key;
        component.toggleExpand(new Event('click'), key);
        expect(component.visibleFlatNodes().map((r) => r.node.label)).toEqual(['Fruits', 'Apple', 'Banana', 'Vegetables']);
    });

    it('should select a single node, close the panel, and notify the CVA onChange', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.toggleOpen();

        const row = component.flatNodes()[0];
        component.onNodeClick(new Event('click'), row);

        expect(component.isSelected(row.key)).toBe(true);
        expect(component.open()).toBe(false);
        expect(onChange).toHaveBeenCalledWith(row.key);
    });

    it('should accumulate selections in multiple mode', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        const [first, second] = component.flatNodes();
        component.onNodeClick(new Event('click'), first);
        component.onNodeClick(new Event('click'), second);

        expect(component.isSelected(first.key)).toBe(true);
        expect(component.isSelected(second.key)).toBe(true);
        expect(onChange).toHaveBeenCalledWith([first.key, second.key]);
    });

    it('should expand instead of selecting a node marked selectable: false', () => {
        fixture.componentRef.setInput('options', [{ label: 'Group', selectable: false, children: [{ label: 'Leaf' }] }]);
        fixture.detectChanges();
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        const group = component.flatNodes()[0];
        component.onNodeClick(new Event('click'), group);

        expect(component.isSelected(group.key)).toBe(false);
        expect(onChange).not.toHaveBeenCalled();
        expect(component.visibleFlatNodes().map((r) => r.node.label)).toEqual(['Group', 'Leaf']);
    });

    it('should put inputId on the trigger so a label can point at it', () => {
        fixture.componentRef.setInput('inputId', 'perm');
        fixture.detectChanges();

        expect((fixture.nativeElement as HTMLElement).querySelector('[role="combobox"]')?.id).toBe('perm');
    });

    it('should propagate checkbox selection down to descendants', () => {
        fixture.componentRef.setInput('selectionMode', 'checkbox');
        const parentKey = component.flatNodes()[0].key;
        component.toggleExpand(new Event('click'), parentKey);
        fixture.detectChanges();

        const parentRow = component.flatNodes()[0];
        component.onNodeClick(new Event('click'), parentRow);

        expect(component.isSelected(parentKey)).toBe(true);
        const childRow = component.flatNodes().find((r) => r.node.label === 'Apple')!;
        expect(component.isSelected(childRow.key)).toBe(true);
    });

    it('should filter options by label', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        component.onFilterInput('carrot');
        expect(component.visibleFlatNodes().map((r) => r.node.label)).toContain('Carrot');
        expect(component.visibleFlatNodes().map((r) => r.node.label)).not.toContain('Apple');
    });

    it('should render filterPlaceholder on the filter input', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.componentRef.setInput('appendTo', 'self');
        fixture.componentRef.setInput('filterPlaceholder', 'Find branch');
        component.toggleOpen();
        fixture.detectChanges();
        const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
        expect(input.placeholder).toBe('Find branch');
    });

    it('should clear all selections via clear()', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.onNodeClick(new Event('click'), component.flatNodes()[0]);

        component.clear(new Event('click'));

        expect(component.selectedKeys().size).toBe(0);
        expect(onChange).toHaveBeenCalledWith([]);
    });

    it('should reflect writeValue for single and array forms', () => {
        const key = component.flatNodes()[0].key;
        component.writeValue(key);
        expect(component.isSelected(key)).toBe(true);

        component.writeValue([key]);
        expect(component.isSelected(key)).toBe(true);

        component.writeValue(null);
        expect(component.selectedKeys().size).toBe(0);
    });

    it('should open on Enter/Space and close on Escape via onTriggerKeyDown', () => {
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
        expect(component.open()).toBe(true);

        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
        expect(component.open()).toBe(false);
    });
});
