import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarouselComponent } from './carousel.component';

describe('CarouselComponent', () => {
    let fixture: ComponentFixture<CarouselComponent>;
    let component: CarouselComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [CarouselComponent] });
        fixture = TestBed.createComponent(CarouselComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', [1, 2, 3, 4, 5]);
        fixture.componentRef.setInput('numVisible', 2);
        fixture.componentRef.setInput('numScroll', 2);
        fixture.detectChanges();
    });

    it('should compute the page count from value length, numVisible, and numScroll', () => {
        expect(component.pageCount()).toBe(3);
    });

    it('should advance to the next page and emit onPage', () => {
        const pages: number[] = [];
        component.onPage.subscribe((p) => pages.push(p));
        component.next();
        expect(component.page()).toBe(1);
        expect(pages).toEqual([1]);
    });

    it('should not advance past the last page when circular is false', () => {
        component['setPage'](2);
        component.next();
        expect(component.page()).toBe(2);
    });

    it('should wrap to the first page from the last page when circular is true', () => {
        fixture.componentRef.setInput('circular', true);
        fixture.detectChanges();
        component['setPage'](2);
        component.next();
        expect(component.page()).toBe(0);
    });

    it('should not go before the first page, and wrap from it when circular', () => {
        component.prev();
        expect(component.page()).toBe(0);

        fixture.componentRef.setInput('circular', true);
        fixture.detectChanges();
        component.prev();
        expect(component.page()).toBe(2);
    });

    it('should disable back/forward navigation buttons at the boundaries when not circular', () => {
        expect(component.isBackwardDisabled()).toBe(true);
        expect(component.isForwardDisabled()).toBe(false);
        component['setPage'](2);
        expect(component.isForwardDisabled()).toBe(true);
    });

    it('should navigate forward/backward with ArrowRight/ArrowLeft in horizontal orientation', () => {
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(component.page()).toBe(1);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(component.page()).toBe(0);
    });

    it('should use ArrowDown/ArrowUp for navigation in vertical orientation', () => {
        fixture.componentRef.setInput('orientation', 'vertical');
        fixture.detectChanges();
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.page()).toBe(1);
    });

    it('should advance on a leftward swipe past the threshold', () => {
        component.onTouchStart({ touches: [{ clientX: 100, clientY: 0 }] } as unknown as TouchEvent);
        component.onTouchEnd({ changedTouches: [{ clientX: 50, clientY: 0 }] } as unknown as TouchEvent);
        expect(component.page()).toBe(1);
    });

    it('should not react to a swipe under the threshold', () => {
        component.onTouchStart({ touches: [{ clientX: 100, clientY: 0 }] } as unknown as TouchEvent);
        component.onTouchEnd({ changedTouches: [{ clientX: 95, clientY: 0 }] } as unknown as TouchEvent);
        expect(component.page()).toBe(0);
    });

    it('should auto-advance pages on an interval when autoplayInterval is set', () => {
        vi.useFakeTimers();
        try {
            fixture.componentRef.setInput('autoplayInterval', 1000);
            fixture.detectChanges();
            vi.advanceTimersByTime(1000);
            expect(component.page()).toBe(1);
        }
        finally {
            vi.useRealTimers();
        }
    });

    it('should clamp the current page down when the page count shrinks', () => {
        component['setPage'](2);
        fixture.componentRef.setInput('value', [1, 2]);
        fixture.detectChanges();
        expect(component.page()).toBeLessThanOrEqual(component.pageCount() - 1);
    });
});
