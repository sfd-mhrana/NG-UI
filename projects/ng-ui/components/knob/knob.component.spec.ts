import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KnobComponent } from './knob.component';

describe('KnobComponent', () => {
    let fixture: ComponentFixture<KnobComponent>;
    let component: KnobComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [KnobComponent] });
        fixture = TestBed.createComponent(KnobComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should default to 0 within the default [0, 100] range', () => {
        expect(component.value()).toBe(0);
        expect(component.dashOffset()).toBeCloseTo(component.circumference(), 5);
    });

    it('should set the value via writeValue and notify onChange via keyboard step', () => {
        component.writeValue(50);
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));

        expect(component.value()).toBe(51);
        expect(onChange).toHaveBeenCalledWith(51);
    });

    it('should clamp to min/max', () => {
        fixture.componentRef.setInput('min', 0);
        fixture.componentRef.setInput('max', 10);
        fixture.detectChanges();
        component.writeValue(10);

        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(component.value()).toBe(10);
    });

    it('should jump to min/max on Home/End', () => {
        fixture.componentRef.setInput('min', 0);
        fixture.componentRef.setInput('max', 100);
        fixture.detectChanges();
        component.writeValue(50);

        component.onKeydown(new KeyboardEvent('keydown', { key: 'End' }));
        expect(component.value()).toBe(100);

        component.onKeydown(new KeyboardEvent('keydown', { key: 'Home' }));
        expect(component.value()).toBe(0);
    });

    it('should step by 10x on PageUp/PageDown', () => {
        component.writeValue(50);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'PageUp' }));
        expect(component.value()).toBe(60);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'PageDown' }));
        component.onKeydown(new KeyboardEvent('keydown', { key: 'PageDown' }));
        expect(component.value()).toBe(40);
    });

    it('should ignore keyboard interaction when disabled or readonly', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.writeValue(50);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
        expect(component.value()).toBe(50);
    });

    it('should format the display value using the value template', () => {
        fixture.componentRef.setInput('valueTemplate', '{value}%');
        fixture.detectChanges();
        component.writeValue(42);
        expect(component.displayValue()).toBe('42%');
    });

    it('should compute the radius from size and stroke width', () => {
        fixture.componentRef.setInput('size', 120);
        fixture.componentRef.setInput('strokeWidth', 20);
        fixture.detectChanges();
        expect(component.radius()).toBe(40);
    });
});
