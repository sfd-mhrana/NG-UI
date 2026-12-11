import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelectComponent } from './select.component';

interface Opt {
    label: string;
    value: string;
}

describe('SelectComponent', () => {
    let fixture: ComponentFixture<SelectComponent>;
    let component: SelectComponent;

    const options: Opt[] = [
        { label: 'Apple', value: 'a' },
        { label: 'Banana', value: 'b' },
        { label: 'Cherry', value: 'c' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [SelectComponent] });
        fixture = TestBed.createComponent(SelectComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('options', options);
        fixture.componentRef.setInput('appendTo', 'self');
        fixture.detectChanges();
    });

    it('should show the placeholder when nothing is selected', () => {
        fixture.componentRef.setInput('placeholder', 'Choose one');
        fixture.detectChanges();
        expect(component.selectedLabel()).toBe('');
        expect(fixture.nativeElement.querySelector('[data-select-label]').textContent).toContain('Choose one');
    });

    it('should toggle the panel open and closed via the trigger button', () => {
        fixture.nativeElement.querySelector('button').click();
        fixture.detectChanges();
        expect(component.open()).toBe(true);
        fixture.nativeElement.querySelector('button').click();
        expect(component.open()).toBe(false);
    });

    it('should select an option, update selectedLabel, and notify onChange', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const emitted: unknown[] = [];
        component.onChange.subscribe((v) => emitted.push(v));

        component.selectOption(options[1]);

        expect(component.value()).toBe('b');
        expect(component.selectedLabel()).toBe('Banana');
        expect(onChange).toHaveBeenCalledWith('b');
        expect(emitted).toEqual(['b']);
        expect(component.open()).toBe(false);
    });

    it('should filter options by label', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        component.setFilter('an');
        expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Banana']);
    });

    it('should navigate focus with ArrowDown and select with Enter', () => {
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.open()).toBe(true);
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.focusedOptionIndex()).toBe(1);

        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(onChange).toHaveBeenCalledWith('b');
    });

    it('should close the panel on Escape', () => {
        component.toggleOpen();
        component.onTriggerKeyDown(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(component.open()).toBe(false);
    });

    it('should clear the selection via clear()', () => {
        component.selectOption(options[0]);
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const cleared: void[] = [];
        component.onClear.subscribe(() => cleared.push(undefined));

        component.clear(new Event('click'));

        expect(component.value()).toBeNull();
        expect(onChange).toHaveBeenCalledWith(null);
        expect(cleared.length).toBe(1);
    });

    it('should not toggle open while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.toggleOpen();
        expect(component.open()).toBe(false);
    });

    it('should implement writeValue for ControlValueAccessor', () => {
        component.writeValue('c');
        expect(component.selectedLabel()).toBe('Cherry');
    });

    it('should update the value directly when editable and typing a matching label', () => {
        fixture.componentRef.setInput('editable', true);
        fixture.detectChanges();
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        component.onEditableInput('Banana');

        expect(onChange).toHaveBeenCalledWith('b');
    });

    describe('selectedObject (lazy/filtered edit-form pinning)', () => {
        it('resolves the label from selectedObject when the value is missing from the loaded options page', () => {
            fixture.componentRef.setInput('options', [options[0]]);
            fixture.componentRef.setInput('selectedObject', { label: 'Durian', value: 'd' });
            component.writeValue('d');
            fixture.detectChanges();

            expect(component.selectedLabel()).toBe('Durian');
            expect(component.selectedOption()).toEqual({ label: 'Durian', value: 'd' });
        });

        it('pins the selectedObject into filteredOptions so it renders as a row', () => {
            fixture.componentRef.setInput('options', [options[0]]);
            fixture.componentRef.setInput('selectedObject', { label: 'Durian', value: 'd' });
            component.writeValue('d');
            fixture.detectChanges();

            expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Durian', 'Apple']);
        });

        it('does not duplicate the entry when the value is already present in options', () => {
            fixture.componentRef.setInput('selectedObject', options[1]);
            component.writeValue('b');
            fixture.detectChanges();

            expect(component.filteredOptions().length).toBe(options.length);
        });

        it('ignores a selectedObject that does not match the current value', () => {
            fixture.componentRef.setInput('options', [options[0]]);
            fixture.componentRef.setInput('selectedObject', { label: 'Durian', value: 'd' });
            component.writeValue('a');
            fixture.detectChanges();

            expect(component.selectedLabel()).toBe('Apple');
            expect(component.filteredOptions().map((o) => (o as Opt).label)).toEqual(['Apple']);
        });
    });
});
