import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrderListComponent } from './orderlist.component';

describe('OrderListComponent', () => {
    let fixture: ComponentFixture<OrderListComponent<string>>;
    let component: OrderListComponent<string>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [OrderListComponent] });
        fixture = TestBed.createComponent(OrderListComponent<string>);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', ['A', 'B', 'C', 'D']);
        fixture.detectChanges();
    });

    it('should select an item on click and emit onSelectionChange', () => {
        const events: string[][] = [];
        component.onSelectionChange.subscribe((v) => events.push(v));
        component.onItemClick(new MouseEvent('click'), 'B', 1);
        expect(component.isSelected('B')).toBe(true);
        expect(events).toEqual([['B']]);
    });

    it('should move the selected item up and emit onReorder', () => {
        component.onItemClick(new MouseEvent('click'), 'C', 2);
        const reordered: string[][] = [];
        component.onReorder.subscribe((v) => reordered.push(v));

        component.moveUp();

        expect(component.value()).toEqual(['A', 'C', 'B', 'D']);
        expect(reordered).toEqual([['A', 'C', 'B', 'D']]);
    });

    it('should move the selected item down', () => {
        component.onItemClick(new MouseEvent('click'), 'B', 1);
        component.moveDown();
        expect(component.value()).toEqual(['A', 'C', 'B', 'D']);
    });

    it('should move the selected item to the top', () => {
        component.onItemClick(new MouseEvent('click'), 'C', 2);
        component.moveTop();
        expect(component.value()).toEqual(['C', 'A', 'B', 'D']);
    });

    it('should move the selected item to the bottom', () => {
        component.onItemClick(new MouseEvent('click'), 'B', 1);
        component.moveBottom();
        expect(component.value()).toEqual(['A', 'C', 'D', 'B']);
    });

    it('should not move when there is no selection', () => {
        component.moveUp();
        expect(component.value()).toEqual(['A', 'B', 'C', 'D']);
    });

    it('should filter the visible items', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        component.onFilterInput({ target: { value: 'b' } } as unknown as Event);
        expect(component.filteredValue()).toEqual(['B']);
    });

    it('should move a selected item up/down via Alt+ArrowUp/Down', () => {
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true }), 'C', 2);
        expect(component.value()).toEqual(['A', 'C', 'B', 'D']);
    });

    it('should toggle selection with multiple mode when multiple is true', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        component.onItemClick(new MouseEvent('click'), 'A', 0);
        component.onItemClick(new MouseEvent('click'), 'B', 1);
        expect(component.selectedItems().length).toBe(2);
    });

    it('should replace the selection with a single item when multiple is false', () => {
        fixture.componentRef.setInput('multiple', false);
        fixture.detectChanges();
        component.onItemClick(new MouseEvent('click'), 'A', 0);
        component.onItemClick(new MouseEvent('click'), 'B', 1);
        expect(component.selectedItems()).toEqual(['B']);
    });

    it('should ignore interaction while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.onItemClick(new MouseEvent('click'), 'A', 0);
        expect(component.isSelected('A')).toBe(false);
    });
});
