import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelectButtonComponent } from './selectbutton.component';

interface Opt {
    label: string;
    value: string;
    disabled?: boolean;
}

describe('SelectButtonComponent', () => {
    let fixture: ComponentFixture<SelectButtonComponent>;
    let component: SelectButtonComponent;

    const options: Opt[] = [
        { label: 'One', value: '1' },
        { label: 'Two', value: '2' },
        { label: 'Three', value: '3', disabled: true },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [SelectButtonComponent] });
        fixture = TestBed.createComponent(SelectButtonComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('options', options);
        fixture.detectChanges();
    });

    it('should select a single option and notify the accessor', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const events: unknown[] = [];
        component.onChange.subscribe((e) => events.push(e.value));

        component.select(options[0]);

        expect(component.isSelected(options[0])).toBe(true);
        expect(onChange).toHaveBeenCalledWith('1');
        expect(events).toEqual(['1']);
    });

    it('should deselect the current option when clicking it again (allowEmpty default true)', () => {
        component.select(options[0]);
        component.select(options[0]);
        expect(component.isSelected(options[0])).toBe(false);
    });

    it('should not allow deselecting when allowEmpty is false', () => {
        fixture.componentRef.setInput('allowEmpty', false);
        fixture.detectChanges();
        component.select(options[0]);
        component.select(options[0]);
        expect(component.isSelected(options[0])).toBe(true);
    });

    it('should accumulate multiple selections when multiple is true', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        component.select(options[0]);
        component.select(options[1]);
        expect(component.isSelected(options[0])).toBe(true);
        expect(component.isSelected(options[1])).toBe(true);
    });

    it('should not allow removing the last item in multiple mode when allowEmpty is false', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.componentRef.setInput('allowEmpty', false);
        fixture.detectChanges();
        component.select(options[0]);
        component.select(options[0]);
        expect(component.isSelected(options[0])).toBe(true);
    });

    it('should ignore clicks on disabled options', () => {
        component.select(options[2]);
        expect(component.isSelected(options[2])).toBe(false);
    });

    it('should implement writeValue for single and multiple modes', () => {
        component.writeValue('2');
        expect(component.isSelected(options[1])).toBe(true);

        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        component.writeValue(['1', '2']);
        expect(component.isSelected(options[0])).toBe(true);
        expect(component.isSelected(options[1])).toBe(true);
    });
});
