import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SliderComponent } from './slider.component';

describe('SliderComponent', () => {
    let fixture: ComponentFixture<SliderComponent>;
    let component: SliderComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [SliderComponent] });
        fixture = TestBed.createComponent(SliderComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should default to 0 within [0, 100]', () => {
        expect(component.end()).toBe(0);
        expect(component.endPercent()).toBe(0);
    });

    it('should implement writeValue for a single value', () => {
        component.writeValue(50);
        expect(component.end()).toBe(50);
        expect(component.endPercent()).toBe(50);
    });

    it('should implement writeValue for a range [start, end]', () => {
        fixture.componentRef.setInput('range', true);
        fixture.detectChanges();
        component.writeValue([20, 80]);
        expect(component.start()).toBe(20);
        expect(component.end()).toBe(80);
    });

    it('should step the end handle with ArrowRight/ArrowLeft and notify onChange', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const emitted: unknown[] = [];
        component.onChangeEvent.subscribe((e) => emitted.push(e));

        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 1);

        expect(component.end()).toBe(1);
        expect(onChange).toHaveBeenCalledWith(1);
        expect(emitted.length).toBe(1);
    });

    it('should jump to min/max on Home/End', () => {
        fixture.componentRef.setInput('max', 100);
        fixture.detectChanges();
        component.onKeydown(new KeyboardEvent('keydown', { key: 'End' }), 1);
        expect(component.end()).toBe(100);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'Home' }), 1);
        expect(component.end()).toBe(0);
    });

    it('should keep the start handle from crossing above the end handle', () => {
        fixture.componentRef.setInput('range', true);
        fixture.detectChanges();
        component.writeValue([20, 30]);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        expect(component.start()).toBeLessThanOrEqual(component.end());
    });

    it('should ignore keyboard interaction while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 1);
        expect(component.end()).toBe(0);
    });

    it('should emit onSlideEnd with the final value(s) after a mouse drag', () => {
        const rect = { left: 0, right: 200, top: 0, bottom: 20, width: 200, height: 20 } as DOMRect;
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect);
        const ends: unknown[] = [];
        component.onSlideEnd.subscribe((e) => ends.push(e));

        component.onTrackDown({ clientX: 100, clientY: 10 } as MouseEvent);
        document.dispatchEvent(new MouseEvent('mouseup'));

        expect(ends.length).toBe(1);
    });
});
