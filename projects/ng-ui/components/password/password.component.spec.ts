import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PasswordComponent } from './password.component';

describe('PasswordComponent', () => {
    let fixture: ComponentFixture<PasswordComponent>;
    let component: PasswordComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [PasswordComponent] });
        fixture = TestBed.createComponent(PasswordComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    it('should mask the input by default', () => {
        expect(input().type).toBe('password');
    });

    it('should update the value and notify onChange on input', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        input().value = 'secret';
        input().dispatchEvent(new Event('input'));
        expect(component.value()).toBe('secret');
        expect(onChange).toHaveBeenCalledWith('secret');
    });

    it('should toggle visibility via the eye button', () => {
        fixture.nativeElement.querySelector('button').click();
        fixture.detectChanges();
        expect(input().type).toBe('text');
    });

    it('should not render a toggle button when toggleMask is false', () => {
        fixture.componentRef.setInput('toggleMask', false);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button')).toBeNull();
    });

    it('should show the feedback meter only while focused with feedback enabled', () => {
        fixture.componentRef.setInput('feedback', true);
        fixture.detectChanges();
        input().dispatchEvent(new Event('focus'));
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Please enter a password');
    });

    it('should classify strength as weak/medium/strong based on the value', () => {
        component.writeValue('abcdef');
        expect(component.strengthLevel()).toBe('weak');

        component.writeValue('Abcdef1');
        expect(component.strengthLevel()).toBe('medium');

        component.writeValue('Abcdefg1');
        expect(component.strengthLevel()).toBe('strong');
    });

    it('should emit onFocus/onBlur and touch the control on blur', () => {
        const onTouched = vi.fn().mockName('onTouched');
        component.registerOnTouched(onTouched);
        const focuses: void[] = [];
        const blurs: void[] = [];
        component.onFocus.subscribe(() => focuses.push(undefined));
        component.onBlur.subscribe(() => blurs.push(undefined));

        input().dispatchEvent(new Event('focus'));
        input().dispatchEvent(new Event('blur'));

        expect(focuses.length).toBe(1);
        expect(blurs.length).toBe(1);
        expect(onTouched).toHaveBeenCalled();
    });
});
