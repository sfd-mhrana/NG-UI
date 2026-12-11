import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListboxComponent } from './listbox.component';

interface Opt {
    label: string;
    value: string;
    disabled?: boolean;
}

describe('ListboxComponent', () => {
    let fixture: ComponentFixture<ListboxComponent>;
    let component: ListboxComponent;

    const options: Opt[] = [
        { label: 'Apple', value: 'a' },
        { label: 'Banana', value: 'b' },
        { label: 'Cherry', value: 'c', disabled: true },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ListboxComponent] });
        fixture = TestBed.createComponent(ListboxComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('options', options);
        fixture.componentRef.setInput('optionDisabled', 'disabled');
        fixture.detectChanges();
    });

    it('should select a single option and notify the accessor', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const events: unknown[] = [];
        component.onChange.subscribe((e) => events.push(e.value));

        component.onOptionClick(new Event('click'), options[0]);

        expect(onChange).toHaveBeenCalledWith('a');
        expect(events).toEqual(['a']);
        expect(component.isSelected(options[0])).toBe(true);
    });

    it('should deselect when clicking the already-selected single option', () => {
        component.onOptionClick(new Event('click'), options[0]);
        component.onOptionClick(new Event('click'), options[0]);
        expect(component.isSelected(options[0])).toBe(false);
    });

    it('should accumulate multiple selections', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        component.onOptionClick(new Event('click'), options[0]);
        component.onOptionClick(new Event('click'), options[1]);
        expect(component.isSelected(options[0])).toBe(true);
        expect(component.isSelected(options[1])).toBe(true);
    });

    it('should not select a disabled option', () => {
        component.onOptionClick(new Event('click'), options[2]);
        expect(component.isSelected(options[2])).toBe(false);
    });

    it('should filter options by label', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        component.onFilterInput({ target: { value: 'an' } } as unknown as Event);
        expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Banana']);
    });

    it('should clear the filter', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        component.onFilterInput({ target: { value: 'an' } } as unknown as Event);
        component.clearFilter();
        expect(component.filteredOptions().length).toBe(3);
    });

    it('should navigate focus with ArrowDown/ArrowUp and select with Enter', () => {
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.focusedOptionIndex()).toBe(0);
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.focusedOptionIndex()).toBe(1);

        component.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(component.isSelected(options[1])).toBe(true);
    });

    it('should select/deselect all selectable options via toggleSelectAll', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        const selectAllEvents: boolean[] = [];
        component.onSelectAllChange.subscribe((v) => selectAllEvents.push(v));

        component.toggleSelectAll(new Event('click'));
        expect(component.isSelected(options[0])).toBe(true);
        expect(component.isSelected(options[1])).toBe(true);
        expect(component.isSelected(options[2])).toBe(false);
        expect(selectAllEvents).toEqual([true]);

        component.toggleSelectAll(new Event('click'));
        expect(component.isSelected(options[0])).toBe(false);
    });

    it('should group options and skip empty groups when filtering', () => {
        fixture.componentRef.setInput('group', true);
        fixture.componentRef.setInput('filter', true);
        fixture.componentRef.setInput('options', [
            { label: 'Fruits', items: [{ label: 'Apple', value: 'a' }] },
            { label: 'Veggies', items: [{ label: 'Carrot', value: 'c' }] },
        ]);
        fixture.detectChanges();

        component.onFilterInput({ target: { value: 'app' } } as unknown as Event);
        const flat = component.flatItems();
        expect(flat.some((i) => i.kind === 'group' && i.label === 'Veggies')).toBe(false);
        expect(flat.some((i) => i.kind === 'group' && i.label === 'Fruits')).toBe(true);
    });

    it('should implement writeValue', () => {
        component.writeValue('b');
        expect(component.isSelected(options[1])).toBe(true);
    });
});
