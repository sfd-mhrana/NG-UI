import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputNumberComponent } from './inputnumber.component';

describe('InputNumberComponent', () => {
    let fixture: ComponentFixture<InputNumberComponent>;
    let component: InputNumberComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [InputNumberComponent] });
        fixture = TestBed.createComponent(InputNumberComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    it('should format an initial value via writeValue', () => {
        component.writeValue(1234);
        expect(component.displayText()).toBe('1,234');
    });

    it('should parse typed input into a numeric value and notify onChange', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        input().value = '1,234.5';
        input().dispatchEvent(new Event('input'));

        expect(component.value()).toBe(1234.5);
        expect(onChange).toHaveBeenCalledWith(1234.5);
    });

    it('should increment and decrement by step, clamped to min/max', () => {
        fixture.componentRef.setInput('min', 0);
        fixture.componentRef.setInput('max', 5);
        fixture.componentRef.setInput('step', 2);
        fixture.detectChanges();
        component.writeValue(4);

        component.increment();
        expect(component.value()).toBe(5);

        component.decrement();
        component.decrement();
        component.decrement();
        expect(component.value()).toBe(0);
    });

    it('should jump to min/max on Home/End keydown', () => {
        fixture.componentRef.setInput('min', 0);
        fixture.componentRef.setInput('max', 100);
        fixture.detectChanges();

        component.onKeyDownHandler(new KeyboardEvent('keydown', { key: 'End' }));
        expect(component.value()).toBe(100);

        component.onKeyDownHandler(new KeyboardEvent('keydown', { key: 'Home' }));
        expect(component.value()).toBe(0);
    });

    it('should spin up/down on ArrowUp/ArrowDown', () => {
        component.writeValue(1);
        component.onKeyDownHandler(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
        expect(component.value()).toBe(2);
        component.onKeyDownHandler(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        component.onKeyDownHandler(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.value()).toBe(0);
    });

    it('should format and clamp the value on blur', () => {
        fixture.componentRef.setInput('max', 10);
        fixture.detectChanges();
        input().value = '50';
        input().dispatchEvent(new Event('input'));

        component.handleBlur();

        expect(component.value()).toBe(10);
        expect(component.displayText()).toBe('10');
    });

    it('should format as currency when mode is currency', () => {
        fixture.componentRef.setInput('mode', 'currency');
        fixture.componentRef.setInput('currency', 'USD');
        fixture.componentRef.setInput('locale', 'en-US');
        fixture.detectChanges();
        component.writeValue(9.5);
        expect(component.displayText()).toContain('$');
    });

    it('should ignore increment/decrement/typing while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.writeValue(1);
        component.increment();
        expect(component.value()).toBe(1);
    });

    it('should not update the value while readonly', () => {
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        input().value = '99';
        input().dispatchEvent(new Event('input'));
        expect(component.value()).toBeNull();
    });

    it('should emit onInput only when the parsed value actually changes', () => {
        const events: unknown[] = [];
        component.onInputEvent.subscribe((e) => events.push(e));
        input().value = '5';
        input().dispatchEvent(new Event('input'));
        input().value = '5';
        input().dispatchEvent(new Event('input'));
        expect(events.length).toBe(1);
    });

    it('should return null for empty/blank input', () => {
        component.writeValue(5);
        input().value = '';
        input().dispatchEvent(new Event('input'));
        expect(component.value()).toBeNull();
    });
});
