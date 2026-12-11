import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToggleButtonComponent } from './togglebutton.component';

describe('ToggleButtonComponent', () => {
    let fixture: ComponentFixture<ToggleButtonComponent>;
    let component: ToggleButtonComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ToggleButtonComponent] });
        fixture = TestBed.createComponent(ToggleButtonComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create unchecked by default showing offLabel', () => {
        expect(component.checked()).toBe(false);
        expect(fixture.nativeElement.textContent).toContain('No');
    });

    it('should show onLabel/offLabel overrides', () => {
        fixture.componentRef.setInput('onLabel', 'On');
        fixture.componentRef.setInput('offLabel', 'Off');
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Off');
    });

    it('should toggle checked state and call onChange/onTouched via CVA', () => {
        const onChange = vi.fn().mockName('onChange');
        const onTouched = vi.fn().mockName('onTouched');
        component.registerOnChange(onChange);
        component.registerOnTouched(onTouched);

        component.toggle();

        expect(component.checked()).toBe(true);
        expect(onChange).toHaveBeenCalledWith(true);
        expect(onTouched).toHaveBeenCalled();
    });

    it('should not toggle when disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.toggle();
        expect(component.checked()).toBe(false);
    });

    it('should not toggle when readonly', () => {
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        component.toggle();
        expect(component.checked()).toBe(false);
    });

    it('should reflect writeValue from a reactive form', () => {
        component.writeValue(true);
        expect(component.checked()).toBe(true);
    });

    it('should reflect the disabled attribute on the button', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    });
});
