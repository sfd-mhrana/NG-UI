import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TooltipDirective } from './tooltip.directive';

@Component({
    imports: [TooltipDirective],
    template: `
    <button
      [fTooltip]="text"
      [tooltipEvent]="event"
      [showDelay]="showDelay"
      [hideDelay]="hideDelay"
      [disabled]="disabled"
    >
      Hover me
    </button>
  `,
})
class TestHostComponent {
    text = 'A helpful tip';
    event: 'hover' | 'focus' | 'both' = 'hover';
    showDelay = 0;
    hideDelay = 0;
    disabled = false;
}

describe('TooltipDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
    });

    afterEach(() => {
        document.querySelectorAll('[role="tooltip"]').forEach((el) => el.remove());
    });

    function button(): HTMLElement {
        return fixture.nativeElement.querySelector('button');
    }

    it('should show a tooltip element on mouseenter with the fTooltip text', () => {
        button().dispatchEvent(new MouseEvent('mouseenter'));
        const tip = document.querySelector('[role="tooltip"]');
        expect(tip).toBeTruthy();
        expect(tip?.textContent).toBe('A helpful tip');
    });

    it('should hide the tooltip on mouseleave', () => {
        button().dispatchEvent(new MouseEvent('mouseenter'));
        expect(document.querySelector('[role="tooltip"]')).toBeTruthy();
        button().dispatchEvent(new MouseEvent('mouseleave'));
        expect(document.querySelector('[role="tooltip"]')).toBeFalsy();
    });

    it('should set aria-describedby on the host while shown', () => {
        button().dispatchEvent(new MouseEvent('mouseenter'));
        expect(button().getAttribute('aria-describedby')).toBeTruthy();
        button().dispatchEvent(new MouseEvent('mouseleave'));
        expect(button().getAttribute('aria-describedby')).toBeNull();
    });

    it('should not show when disabled', () => {
        const disabledFixture = TestBed.createComponent(TestHostComponent);
        disabledFixture.componentInstance.disabled = true;
        disabledFixture.detectChanges();
        disabledFixture.nativeElement.querySelector('button').dispatchEvent(new MouseEvent('mouseenter'));
        expect(document.querySelector('[role="tooltip"]')).toBeFalsy();
    });

    it('should not show when fTooltip text is empty', () => {
        const emptyFixture = TestBed.createComponent(TestHostComponent);
        emptyFixture.componentInstance.text = '';
        emptyFixture.detectChanges();
        emptyFixture.nativeElement.querySelector('button').dispatchEvent(new MouseEvent('mouseenter'));
        expect(document.querySelector('[role="tooltip"]')).toBeFalsy();
    });

    it('should ignore mouseenter when tooltipEvent is focus', () => {
        const focusFixture = TestBed.createComponent(TestHostComponent);
        focusFixture.componentInstance.event = 'focus';
        focusFixture.detectChanges();
        focusFixture.nativeElement.querySelector('button').dispatchEvent(new MouseEvent('mouseenter'));
        expect(document.querySelector('[role="tooltip"]')).toBeFalsy();
    });

    it('should show on focus when tooltipEvent is focus', () => {
        const focusFixture = TestBed.createComponent(TestHostComponent);
        focusFixture.componentInstance.event = 'focus';
        focusFixture.detectChanges();
        focusFixture.nativeElement.querySelector('button').dispatchEvent(new Event('focus'));
        expect(document.querySelector('[role="tooltip"]')).toBeTruthy();
    });

    it('should respect showDelay before displaying the tooltip', () => {
        // Install the fake clock before scheduleShow() schedules the real timer.
        vi.useFakeTimers();
        try {
            const delayFixture = TestBed.createComponent(TestHostComponent);
            delayFixture.componentInstance.showDelay = 200;
            delayFixture.detectChanges();
            const btn: HTMLElement = delayFixture.nativeElement.querySelector('button');

            btn.dispatchEvent(new MouseEvent('mouseenter'));
            expect(document.querySelector('[role="tooltip"]')).toBeFalsy();

            vi.advanceTimersByTime(200);
            expect(document.querySelector('[role="tooltip"]')).toBeTruthy();
        }
        finally {
            vi.useRealTimers();
        }
    });

    it('should hide immediately on click when tooltipEvent is not focus', () => {
        button().dispatchEvent(new MouseEvent('mouseenter'));
        expect(document.querySelector('[role="tooltip"]')).toBeTruthy();
        button().dispatchEvent(new MouseEvent('click'));
        expect(document.querySelector('[role="tooltip"]')).toBeFalsy();
    });
});
