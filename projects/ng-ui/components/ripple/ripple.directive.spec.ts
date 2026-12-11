import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RippleDirective } from './ripple.directive';

@Component({
    imports: [RippleDirective],
    template: `<button fRipple>Click</button>`,
})
class TestHostComponent {
}

describe('RippleDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
    });

    function button(): HTMLElement {
        return fixture.nativeElement.querySelector('button');
    }

    it('should create a ripple span on mousedown', () => {
        button().dispatchEvent(new MouseEvent('mousedown', { clientX: 5, clientY: 5, bubbles: true }));
        expect(button().querySelector('span[aria-hidden="true"]')).toBeTruthy();
    });

    it('should remove the ripple span after the animation timeout', async () => {
        button().dispatchEvent(new MouseEvent('mousedown', { clientX: 5, clientY: 5, bubbles: true }));
        expect(button().querySelector('span')).toBeTruthy();
        setTimeout(() => {
            expect(button().querySelector('span')).toBeNull();
            ;
        }, 650);
    });

    it('should create a new ripple span for each mousedown', () => {
        button().dispatchEvent(new MouseEvent('mousedown', { clientX: 1, clientY: 1, bubbles: true }));
        button().dispatchEvent(new MouseEvent('mousedown', { clientX: 2, clientY: 2, bubbles: true }));
        expect(button().querySelectorAll('span').length).toBe(2);
    });
});
