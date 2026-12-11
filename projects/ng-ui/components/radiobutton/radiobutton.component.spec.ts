import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RadioButtonComponent } from './radiobutton.component';

describe('RadioButtonComponent', () => {
    let fixture: ComponentFixture<RadioButtonComponent>;
    let component: RadioButtonComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [RadioButtonComponent] });
        fixture = TestBed.createComponent(RadioButtonComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', 'a');
        fixture.detectChanges();
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    it('should be checked when the model value matches its own value', () => {
        component.writeValue('a');
        fixture.detectChanges();
        expect(input().checked).toBe(true);
    });

    it('should be unchecked when the model value does not match', () => {
        component.writeValue('b');
        fixture.detectChanges();
        expect(input().checked).toBe(false);
    });

    it('should update the model, notify onChange, and emit onClick when selected', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const clicks: unknown[] = [];
        component.onClick.subscribe((e) => clicks.push(e));

        input().dispatchEvent(new Event('change'));

        expect(component.isChecked()).toBe(true);
        expect(onChange).toHaveBeenCalledWith('a');
        expect(clicks).toEqual([{ originalEvent: expect.anything(), value: 'a' }]);
    });

    it('should prevent selection when readonly', () => {
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        const event = new MouseEvent('click', { cancelable: true });
        input().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });

    it('should emit onBlur and notify touched on blur', () => {
        const onTouched = vi.fn().mockName('onTouched');
        component.registerOnTouched(onTouched);
        const blurred: void[] = [];
        component.onBlur.subscribe(() => blurred.push(undefined));

        input().dispatchEvent(new Event('blur'));

        expect(onTouched).toHaveBeenCalled();
        expect(blurred.length).toBe(1);
    });

    it('should apply an invalid border class when invalid', () => {
        fixture.componentRef.setInput('invalid', true);
        fixture.detectChanges();
        expect(component.boxClass()).toContain('border-red-400');
    });
});
