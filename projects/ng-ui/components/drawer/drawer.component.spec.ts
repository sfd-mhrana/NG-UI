import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { DrawerComponent } from './drawer.component';

describe('DrawerComponent', () => {
    let fixture: ComponentFixture<DrawerComponent>;
    let component: DrawerComponent;
    let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        overlayStack = {
            open: vi.fn().mockReturnValue(1000),
            lockScroll: vi.fn(),
            unlockScroll: vi.fn(),
        };
        TestBed.configureTestingModule({
            imports: [DrawerComponent],
            providers: [{ provide: OverlayStackService, useValue: overlayStack }],
        });
        fixture = TestBed.createComponent(DrawerComponent);
        component = fixture.componentInstance;
    });

    it('should not render when visible is false', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="complementary"]')).toBeNull();
    });

    it('should render with the header text and emit onShow when opened', () => {
        const shows: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));
        fixture.componentRef.setInput('visible', true);
        fixture.componentRef.setInput('header', 'Filters');
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('h2').textContent.trim()).toBe('Filters');
        expect(shows.length).toBe(1);
    });

    it('should close and emit onHide when close() is called', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        const hides: void[] = [];
        component.onHide.subscribe(() => hides.push(undefined));

        component.close();

        expect(component.visible()).toBe(false);
        expect(hides.length).toBe(1);
    });

    it('should close on Escape when closeOnEscape is true', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();

        component.onEscape();

        expect(component.visible()).toBe(false);
    });

    it('should map right/left position to the corresponding panel classes', () => {
        fixture.componentRef.setInput('position', 'left');
        fixture.detectChanges();
        expect(component.panelClass()).toContain('drawer-left');
        expect(component.panelClass()).toContain('mr-auto');
    });

    it('should use full-width sizing when fullScreen is true', () => {
        fixture.componentRef.setInput('fullScreen', true);
        fixture.detectChanges();
        expect(component.panelClass()).toContain('w-full');
    });

    it('should render a close button that closes the drawer', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('[aria-label="Close"]').click();
        expect(component.visible()).toBe(false);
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

            expect(component.closing()).toBe(true);
            expect(component.rendered()).toBe(true);
            expect(component.zIndex()).toBe(1000);

            vi.advanceTimersByTime(200);
            fixture.detectChanges();

            expect(component.rendered()).toBe(false);
            expect(component.zIndex()).toBeNull();
        } finally {
            vi.useRealTimers();
        }
    });

    it('should not lock scroll by default (blockScroll defaults to false)', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        expect(overlayStack.lockScroll).not.toHaveBeenCalled();
    });

    it('should lock scroll immediately when modal and blockScroll are true, and unlock immediately on close', () => {
        fixture.componentRef.setInput('blockScroll', true);
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();

        expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);

        component.close();
        fixture.detectChanges();

        expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
    });

    it('should unlock scroll exactly once via DestroyRef cleanup if destroyed while still open', () => {
        fixture.componentRef.setInput('blockScroll', true);
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();

        fixture.destroy();

        expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
    });

    it('should not call unlockScroll on destroy if it was never locked', () => {
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        fixture.destroy();
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();
    });
});
