import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CheckboxComponent } from './checkbox.component';

describe('CheckboxComponent', () => {
    let fixture: ComponentFixture<CheckboxComponent>;
    let component: CheckboxComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [CheckboxComponent] });
        fixture = TestBed.createComponent(CheckboxComponent);
        component = fixture.componentInstance;
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    it('should reflect the checked model on the native input', () => {
        component.checked.set(true);
        fixture.detectChanges();
        expect(input().checked).toBe(true);
    });

    it('should update the checked model and emit onChange when toggled', () => {
        fixture.detectChanges();
        const events: boolean[] = [];
        component.onChangeEvent.subscribe((e) => events.push(e.checked));

        input().checked = true;
        input().dispatchEvent(new Event('change'));

        expect(component.checked()).toBe(true);
        expect(events).toEqual([true]);
    });

    it('should notify the ControlValueAccessor onChange callback', () => {
        fixture.detectChanges();
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        input().checked = true;
        input().dispatchEvent(new Event('change'));

        expect(onChange).toHaveBeenCalledWith(true);
    });

    it('should ignore clicks when readonly', () => {
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        const event = new MouseEvent('click', { cancelable: true });
        input().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });

    it('should show a minus icon when indeterminate', () => {
        fixture.componentRef.setInput('indeterminate', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
        expect(input().indeterminate).toBe(true);
    });

    it('should emit onBlur and touch on blur, and notify ControlValueAccessor touched', () => {
        fixture.detectChanges();
        const onTouched = vi.fn().mockName('onTouched');
        component.registerOnTouched(onTouched);
        const blurred: void[] = [];
        component.onBlur.subscribe(() => blurred.push(undefined));
        const touched: void[] = [];
        component.touch.subscribe(() => touched.push(undefined));

        input().dispatchEvent(new Event('blur'));

        expect(onTouched).toHaveBeenCalled();
        expect(blurred.length).toBe(1);
        expect(touched.length).toBe(1);
    });

    it('should implement writeValue', () => {
        component.writeValue(true);
        expect(component.checked()).toBe(true);
    });

    it('should apply an invalid border class when invalid and touched', () => {
        fixture.componentRef.setInput('invalid', true);
        fixture.componentRef.setInput('touched', true);
        fixture.detectChanges();
        expect(component.boxClass()).toContain('border-red-400');
    });
});
