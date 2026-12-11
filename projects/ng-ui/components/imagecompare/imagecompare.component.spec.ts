import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageCompareComponent } from './imagecompare.component';

describe('ImageCompareComponent', () => {
    let fixture: ComponentFixture<ImageCompareComponent>;
    let component: ImageCompareComponent;

    beforeEach(() => {
        // jsdom has no layout engine — getBoundingClientRect() always returns a
        // zeroed rect, so stub a realistic size for the position-from-cursor math.
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
            top: 0, left: 0, right: 400, bottom: 100, width: 400, height: 100, x: 0, y: 0, toJSON: () => ({}),
        });
        TestBed.configureTestingModule({ imports: [ImageCompareComponent] });
        fixture = TestBed.createComponent(ImageCompareComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should default the slider position to 50%', () => {
        expect(component.position()).toBe(50);
    });

    it('should move the slider position on mousedown based on cursor location', () => {
        const rect = fixture.nativeElement.querySelector('div').getBoundingClientRect();
        const clientX = rect.left + rect.width * 0.25;
        component.onDown({ preventDefault: () => { }, clientX } as MouseEvent);
        expect(component.position()).toBeCloseTo(25, 0);
    });

    it('should clamp the position between 0 and 100', () => {
        const rect = fixture.nativeElement.querySelector('div').getBoundingClientRect();
        component.onDown({ preventDefault: () => { }, clientX: rect.left - 1000 } as MouseEvent);
        expect(component.position()).toBe(0);

        component.onDown({ preventDefault: () => { }, clientX: rect.left + rect.width + 1000 } as MouseEvent);
        expect(component.position()).toBe(100);
    });

    it('should step the position with arrow keys and jump with Home/End', () => {
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(component.position()).toBe(48);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(component.position()).toBe(52);

        component.onKeydown(new KeyboardEvent('keydown', { key: 'Home' }));
        expect(component.position()).toBe(0);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'End' }));
        expect(component.position()).toBe(100);
    });

    it('should clamp keyboard stepping within [0, 100]', () => {
        component.onKeydown(new KeyboardEvent('keydown', { key: 'Home' }));
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(component.position()).toBe(0);
    });

    it('should ignore unrelated keys', () => {
        const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
        component.onKeydown(event);
        expect(component.position()).toBe(50);
        expect(event.defaultPrevented).toBe(false);
    });
});
