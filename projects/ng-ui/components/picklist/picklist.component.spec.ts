import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PickListComponent } from './picklist.component';

describe('PickListComponent', () => {
    let fixture: ComponentFixture<PickListComponent<string>>;
    let component: PickListComponent<string>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [PickListComponent] });
        fixture = TestBed.createComponent(PickListComponent<string>);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('source', ['A', 'B', 'C']);
        fixture.componentRef.setInput('target', []);
        fixture.detectChanges();
    });

    it('should toggle item selection in the source list', () => {
        component.onItemClick('source', 'A', 0);
        expect(component.sourceSelected().has('A')).toBe(true);
        component.onItemClick('source', 'A', 0);
        expect(component.sourceSelected().has('A')).toBe(false);
    });

    it('should move selected source items to the target and emit onMoveToTarget', () => {
        const moved: string[][] = [];
        component.onMoveToTarget.subscribe((v) => moved.push(v));
        component.onItemClick('source', 'A', 0);

        component.moveToTarget();

        expect(component.source()).toEqual(['B', 'C']);
        expect(component.target()).toEqual(['A']);
        expect(moved).toEqual([['A']]);
        expect(component.sourceSelected().size).toBe(0);
    });

    it('should move all source items to target', () => {
        component.moveAllToTarget();
        expect(component.source()).toEqual([]);
        expect(component.target()).toEqual(['A', 'B', 'C']);
    });

    it('should move selected target items back to source', () => {
        component.moveAllToTarget();
        component.onItemClick('target', 'B', 1);
        component.moveToSource();
        expect(component.target()).toEqual(['A', 'C']);
        expect(component.source()).toEqual(['B']);
    });

    it('should move all target items back to source', () => {
        component.moveAllToTarget();
        component.moveAllToSource();
        expect(component.target()).toEqual([]);
        expect(component.source()).toEqual(['A', 'B', 'C']);
    });

    it('should do nothing when moving with no selection/items', () => {
        component.moveToTarget();
        expect(component.source()).toEqual(['A', 'B', 'C']);
    });

    it('should filter both lists independently', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.componentRef.setInput('target', ['Apple', 'Banana']);
        fixture.detectChanges();

        component.onSourceFilterInput({ target: { value: 'a' } } as unknown as Event);
        component.onTargetFilterInput({ target: { value: 'ban' } } as unknown as Event);

        expect(component.filteredSource()).toEqual(['A']);
        expect(component.filteredTarget()).toEqual(['Banana']);
    });

    it('should ignore interaction while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.onItemClick('source', 'A', 0);
        expect(component.sourceSelected().size).toBe(0);
    });

    it('should navigate focus and toggle selection via keyboard', () => {
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }), 'source', 'A', 0);
        expect(component.sourceFocusedIndex()).toBe(1);

        component.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }), 'source', 'B', 1);
        expect(component.sourceSelected().has('B')).toBe(true);
    });

    it('should move via Alt+ArrowRight from source and Alt+ArrowLeft from target', () => {
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true }), 'source', 'A', 0);
        expect(component.target()).toEqual(['A']);

        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true }), 'target', 'A', 0);
        expect(component.source()).toContain('A');
    });
});
