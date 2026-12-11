import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RatingComponent } from './rating.component';

describe('RatingComponent', () => {
    let fixture: ComponentFixture<RatingComponent>;
    let component: RatingComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [RatingComponent] });
        fixture = TestBed.createComponent(RatingComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should render the configured number of stars', () => {
        fixture.componentRef.setInput('stars', 7);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('[role="radio"]').length).toBe(7);
    });

    it('should set the value and notify onChange/onRate on click', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const rates: number[] = [];
        component.onRate.subscribe((e) => rates.push(e.value));

        component.setValue(3);

        expect(component.value()).toBe(3);
        expect(onChange).toHaveBeenCalledWith(3);
        expect(rates).toEqual([3]);
    });

    it('should clear the value when clicking the same star again (cancel enabled)', () => {
        component.setValue(3);
        component.setValue(3);
        expect(component.value()).toBe(0);
    });

    it('should not clear on repeat click when cancel is false', () => {
        fixture.componentRef.setInput('cancel', false);
        fixture.detectChanges();
        component.setValue(3);
        component.setValue(3);
        expect(component.value()).toBe(3);
    });

    it('should clear via applyValue(0) from the cancel button', () => {
        component.setValue(4);
        component.applyValue(0);
        expect(component.value()).toBe(0);
    });

    it('should step the value with ArrowRight/Left and clamp within [0, stars]', () => {
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(component.value()).toBe(1);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(component.value()).toBe(0);
    });

    it('should jump to 0/stars on Home/End', () => {
        component.onKeydown(new KeyboardEvent('keydown', { key: 'End' }));
        expect(component.value()).toBe(5);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'Home' }));
        expect(component.value()).toBe(0);
    });

    it('should ignore interaction while disabled or readonly', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.setValue(4);
        expect(component.value()).toBe(0);
    });

    it('should implement writeValue', () => {
        component.writeValue(4);
        expect(component.value()).toBe(4);
    });
});
