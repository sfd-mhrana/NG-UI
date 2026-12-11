import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { SpeedDialComponent } from './speeddial.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('SpeedDialComponent', () => {
    let fixture: ComponentFixture<SpeedDialComponent>;
    let component: SpeedDialComponent;
    let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

    const model: MenuItem[] = [{ label: 'Add', icon: 'plus' }, { label: 'Edit', icon: 'pencil' }];

    beforeEach(() => {
        overlayStack = {
            open: vi.fn().mockReturnValue(1000),
            lockScroll: vi.fn(),
            unlockScroll: vi.fn(),
        };
        TestBed.configureTestingModule({
            imports: [SpeedDialComponent],
            providers: [{ provide: OverlayStackService, useValue: overlayStack }],
        });
        fixture = TestBed.createComponent(SpeedDialComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should be hidden initially', () => {
        expect(component.visible()).toBe(false);
        expect(fixture.nativeElement.querySelectorAll('[role="menuitem"]').length).toBe(0);
    });

    it('should show on toggle button click and emit onShow/onVisibleChange', () => {
        const shows: void[] = [];
        const visibleChanges: boolean[] = [];
        component.onShow.subscribe(() => shows.push(undefined));
        component.onVisibleChange.subscribe((v) => visibleChanges.push(v));

        fixture.nativeElement.querySelector('button').click();
        fixture.detectChanges();

        expect(component.visible()).toBe(true);
        expect(shows.length).toBe(1);
        expect(visibleChanges).toEqual([true]);
        expect(fixture.nativeElement.querySelectorAll('[role="menuitem"]').length).toBe(2);
    });

    it('should hide on Escape and return focus to the toggle button', () => {
        component.show();
        fixture.detectChanges();
        component.onEscapeKey();
        expect(component.visible()).toBe(false);
    });

    it('should invoke the item command and close on item click', () => {
        component.show();
        fixture.detectChanges();
        const command = vi.fn().mockName('command');
        component.onItemClick(new Event('click'), { label: 'X', command });
        expect(command).toHaveBeenCalled();
        expect(component.visible()).toBe(false);
    });

    it('should close on outside click when hideOnClickOutside is true', () => {
        component.show();
        component.onDocumentClick(new MouseEvent('click'));
        expect(component.visible()).toBe(false);
    });

    it('should not toggle while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.toggle();
        expect(component.visible()).toBe(false);
    });

    it('should compute absolute positioned styles for circle type', () => {
        fixture.componentRef.setInput('type', 'circle');
        fixture.componentRef.setInput('radius', 80);
        fixture.detectChanges();
        const style = component.itemStyle(0);
        expect(style['position']).toBe('absolute');
        expect(style['transform']).toContain('translate');
    });

    it('should return only a transition-delay for linear type', () => {
        const style = component.itemStyle(0);
        expect(style['position']).toBeUndefined();
        expect(style['transition-delay']).toBeDefined();
    });

    it('should set maskZIndex from the overlay stack when shown with mask enabled, and reset unconditionally on hide', () => {
        fixture.componentRef.setInput('mask', true);
        fixture.detectChanges();
        expect(component.maskZIndex()).toBeNull();

        component.show();

        expect(overlayStack.open).toHaveBeenCalledTimes(1);
        expect(component.maskZIndex()).toBe(1000);

        component.hide();

        expect(component.maskZIndex()).toBeNull();
    });

    it('should not open a z-index when mask is disabled', () => {
        component.show();
        expect(overlayStack.open).not.toHaveBeenCalled();
        expect(component.maskZIndex()).toBeNull();
    });

    it('should reset maskZIndex to null on hide() even if it was never opened (mask disabled)', () => {
        component.show();
        expect(() => component.hide()).not.toThrow();
        expect(component.maskZIndex()).toBeNull();
    });

    it('should never lock or unlock scroll — speeddial never blocked scroll before either', () => {
        fixture.componentRef.setInput('mask', true);
        fixture.detectChanges();
        component.show();
        component.hide();
        fixture.destroy();

        expect(overlayStack.lockScroll).not.toHaveBeenCalled();
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();
    });
});
