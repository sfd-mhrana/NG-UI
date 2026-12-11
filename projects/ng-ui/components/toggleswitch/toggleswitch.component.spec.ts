import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToggleSwitchComponent } from './toggleswitch.component';

describe('ToggleSwitchComponent', () => {
    let fixture: ComponentFixture<ToggleSwitchComponent>;
    let component: ToggleSwitchComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ToggleSwitchComponent] });
        fixture = TestBed.createComponent(ToggleSwitchComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create unchecked by default', () => {
        expect(component.checked()).toBe(false);
    });

    it('should toggle checked and emit the trueValue/falseValue via onChange', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        component.toggle();
        expect(component.checked()).toBe(true);
        expect(onChange).toHaveBeenCalledWith(true);

        component.toggle();
        expect(component.checked()).toBe(false);
        expect(onChange).toHaveBeenCalledWith(false);
    });

    it('should use custom trueValue/falseValue', () => {
        fixture.componentRef.setInput('trueValue', 'yes');
        fixture.componentRef.setInput('falseValue', 'no');
        fixture.detectChanges();

        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.toggle();

        expect(onChange).toHaveBeenCalledWith('yes');
    });

    it('should not toggle when disabled or readonly', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.toggle();
        expect(component.checked()).toBe(false);
    });

    it('should reflect writeValue by comparing against trueValue', () => {
        fixture.componentRef.setInput('trueValue', 'yes');
        fixture.componentRef.setInput('falseValue', 'no');
        fixture.detectChanges();

        component.writeValue('yes');
        expect(component.checked()).toBe(true);

        component.writeValue('no');
        expect(component.checked()).toBe(false);
    });

    it('should combine disabled input with form-disabled state via setDisabledState', () => {
        component.setDisabledState(true);
        expect(component.isDisabled()).toBe(true);
        component.toggle();
        expect(component.checked()).toBe(false);
    });
});
