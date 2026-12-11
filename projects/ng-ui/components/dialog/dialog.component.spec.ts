import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { DialogComponent } from './dialog.component';

describe('DialogComponent', () => {
    let fixture: ComponentFixture<DialogComponent>;
    let component: DialogComponent;
    let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        overlayStack = {
            open: vi.fn().mockReturnValue(1000),
            lockScroll: vi.fn(),
            unlockScroll: vi.fn(),
        };
        TestBed.configureTestingModule({
            imports: [DialogComponent],
            providers: [{ provide: OverlayStackService, useValue: overlayStack }],
        });
        fixture = TestBed.createComponent(DialogComponent);
        component = fixture.componentInstance;
    });

    it('should not render when visible is false', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    });

    it('should render the panel and emit onShow when visible becomes true', () => {
        const shows: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));
        fixture.componentRef.setInput('visible', true);
        fixture.componentRef.setInput('header', 'Edit user');
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();
        expect(fixture.nativeElement.querySelector('h2').textContent.trim()).toBe('Edit user');
        expect(shows.length).toBe(1);
    });

    it('should set visible to false and emit onHide when close() is called', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        const hides: void[] = [];
        component.onHide.subscribe(() => hides.push(undefined));

        component.close();

        expect(component.visible()).toBe(false);
        expect(hides.length).toBe(1);
    });

    it('should close on Escape when closable and closeOnEscape are true', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();

        component.onEscape();

        expect(component.visible()).toBe(false);
    });

    it('should not close on Escape when closeOnEscape is false', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.componentRef.setInput('closeOnEscape', false);
        fixture.detectChanges();

        component.onEscape();

        expect(component.visible()).toBe(true);
    });

    it('should toggle maximized state and emit onMaximize', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        const events: {
            maximized: boolean;
        }[] = [];
        component.onMaximize.subscribe((e) => events.push(e));

        component.toggleMaximize();

        expect(component.maximized()).toBe(true);
        expect(events).toEqual([{ maximized: true }]);
    });

    it('should map position to the corresponding container alignment classes', () => {
        fixture.componentRef.setInput('position', 'topright');
        fixture.detectChanges();
        expect(component.containerPositionClass()).toBe('items-start justify-end');
    });

    it('should render a close button that calls close() when clicked', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        const hides: void[] = [];
        component.onHide.subscribe(() => hides.push(undefined));

        fixture.nativeElement.querySelector('[aria-label="Close"]').click();

        expect(component.visible()).toBe(false);
        expect(hides.length).toBe(1);
    });

    it('should not render a close button when closable is false and there is no header/maximize', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.componentRef.setInput('closable', false);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[aria-label="Close"]')).toBeNull();
    });

    it('should set zIndex from the overlay stack when opened', () => {
        expect(component.zIndex()).toBeNull();

        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();

        expect(overlayStack.open).toHaveBeenCalledTimes(1);
        expect(component.zIndex()).toBe(1000);
    });

    it('should keep the zIndex until the close animation finishes, then reset to null', () => {
        vi.useFakeTimers();
        try {
            fixture.componentRef.setInput('visible', true);
            fixture.detectChanges();
            expect(component.zIndex()).toBe(1000);

            component.close();
            fixture.detectChanges();

            // Still animating out — zIndex must stay valid so the panel doesn't
            // suddenly render under other overlays mid-animation.
            expect(component.closing()).toBe(true);
            expect(component.rendered()).toBe(true);
            expect(component.zIndex()).toBe(1000);

            vi.advanceTimersByTime(180);
            fixture.detectChanges();

            expect(component.rendered()).toBe(false);
            expect(component.zIndex()).toBeNull();
        } finally {
            vi.useRealTimers();
        }
    });

    it('should lock scroll immediately when modal and unlock immediately on close (not deferred to the animation)', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();

        expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);

        component.close();
        fixture.detectChanges();

        expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
    });

    it('should not lock scroll when modal is false and blockScroll is false', () => {
        fixture.componentRef.setInput('modal', false);
        fixture.componentRef.setInput('blockScroll', false);
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();

        expect(overlayStack.lockScroll).not.toHaveBeenCalled();
    });

    it('should unlock scroll exactly once via DestroyRef cleanup if destroyed while still open', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();

        fixture.destroy();

        expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
    });

    it('should not call unlockScroll on destroy if it was never opened', () => {
        fixture.detectChanges();
        fixture.destroy();
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();
    });
});
