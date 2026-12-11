import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MultiSelectComponent } from './multiselect.component';

interface Opt {
    label: string;
    value: string;
    disabled?: boolean;
}

describe('MultiSelectComponent', () => {
    let fixture: ComponentFixture<MultiSelectComponent>;
    let component: MultiSelectComponent;

    const options: Opt[] = [
        { label: 'Apple', value: 'a' },
        { label: 'Banana', value: 'b' },
        { label: 'Cherry', value: 'c', disabled: true },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [MultiSelectComponent] });
        fixture = TestBed.createComponent(MultiSelectComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('options', options);
        fixture.componentRef.setInput('optionDisabled', 'disabled');
        fixture.componentRef.setInput('appendTo', 'self');
        fixture.detectChanges();
    });

    it('should toggle an option selection and notify onChange', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const emitted: unknown[][] = [];
        component.onChange.subscribe((v) => emitted.push(v));

        component.toggleOption(new Event('click'), options[0]);

        expect(component.isSelected(options[0])).toBe(true);
        expect(onChange).toHaveBeenCalledWith(['a']);
        expect(emitted).toEqual([['a']]);

        component.toggleOption(new Event('click'), options[0]);
        expect(component.isSelected(options[0])).toBe(false);
    });

    it('should not select a disabled option', () => {
        component.toggleOption(new Event('click'), options[2]);
        expect(component.isSelected(options[2])).toBe(false);
    });

    it('should respect the selectionLimit', () => {
        fixture.componentRef.setInput('selectionLimit', 1);
        fixture.detectChanges();
        component.toggleOption(new Event('click'), options[0]);
        component.toggleOption(new Event('click'), options[1]);
        expect(component.values()).toEqual(['a']);
    });

    it('should join selected labels for comma display', () => {
        component.toggleOption(new Event('click'), options[0]);
        component.toggleOption(new Event('click'), options[1]);
        expect(component.commaLabel()).toBe('Apple, Banana');
    });

    it('should clear all selections via clearAll()', () => {
        component.toggleOption(new Event('click'), options[0]);
        const cleared: void[] = [];
        component.onClear.subscribe(() => cleared.push(undefined));

        component.clearAll(new Event('click'));

        expect(component.values()).toEqual([]);
        expect(cleared.length).toBe(1);
    });

    it('should select/deselect all filterable non-disabled options via toggleAll', () => {
        const selectAllEvents: boolean[] = [];
        component.onSelectAllChange.subscribe((v) => selectAllEvents.push(v));

        component.toggleAll(new Event('click'));

        expect(component.values()).toEqual(['a', 'b']);
        expect(selectAllEvents).toEqual([true]);

        component.toggleAll(new Event('click'));
        expect(component.values()).toEqual([]);
    });

    it('should filter options by label', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        component.setFilter('an');
        expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Banana']);
    });

    it('should navigate focus with ArrowDown and toggle with Enter', () => {
        // First ArrowDown opens the panel and focuses index 0; the second moves
        // focus forward to index 1 ('b'), since navigableOptions includes
        // disabled options (they're skipped on interaction, not on navigation).
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.open()).toBe(true);
        expect(component.focusedOptionIndex()).toBe(0);
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.focusedOptionIndex()).toBe(1);

        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(onChange).toHaveBeenCalledWith(['b']);
    });

    it('should implement writeValue', () => {
        component.writeValue(['a', 'b']);
        expect(component.values()).toEqual(['a', 'b']);
        expect(component.selectedLabels()).toEqual(['Apple', 'Banana']);
    });

    it('should ignore non-array values in writeValue', () => {
        component.writeValue(null as unknown as string[]);
        expect(component.values()).toEqual([]);
    });

    describe('selectedObjects (lazy/filtered edit-form pinning)', () => {
        it('resolves chip labels from selectedObjects when a value is missing from the loaded options page', () => {
            fixture.componentRef.setInput('options', [options[0]]);
            fixture.componentRef.setInput('selectedObjects', [{ label: 'Durian', value: 'd' }]);
            component.writeValue(['a', 'd']);
            fixture.detectChanges();

            expect(component.selectedLabels()).toEqual(['Durian', 'Apple']);
        });

        it('pins selectedObjects into filteredOptions so they render as rows', () => {
            fixture.componentRef.setInput('options', [options[0]]);
            fixture.componentRef.setInput('selectedObjects', [{ label: 'Durian', value: 'd' }]);
            component.writeValue(['a', 'd']);
            fixture.detectChanges();

            expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Durian', 'Apple']);
        });

        it('does not duplicate an entry already present in options', () => {
            fixture.componentRef.setInput('selectedObjects', [options[1]]);
            component.writeValue(['b']);
            fixture.detectChanges();

            expect(component.filteredOptions().length).toBe(options.length);
        });

        it('ignores selectedObjects entries not among the currently selected values', () => {
            fixture.componentRef.setInput('options', [options[0]]);
            fixture.componentRef.setInput('selectedObjects', [{ label: 'Durian', value: 'd' }]);
            component.writeValue(['a']);
            fixture.detectChanges();

            expect(component.selectedLabels()).toEqual(['Apple']);
            expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Apple']);
        });
    });
});
