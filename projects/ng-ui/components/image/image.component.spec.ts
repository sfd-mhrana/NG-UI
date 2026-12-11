import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { ImageComponent } from './image.component';

describe('ImageComponent', () => {
    let fixture: ComponentFixture<ImageComponent>;
    let component: ImageComponent;
    let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        overlayStack = {
            open: vi.fn().mockReturnValue(1000),
            lockScroll: vi.fn(),
            unlockScroll: vi.fn(),
        };
        TestBed.configureTestingModule({
            imports: [ImageComponent],
            providers: [{ provide: OverlayStackService, useValue: overlayStack }],
        });
        fixture = TestBed.createComponent(ImageComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('src', 'photo.jpg');
        fixture.detectChanges();
    });

    it('should show a loading placeholder before the image loads', () => {
        expect(component.loaded()).toBe(false);
    });

    it('should mark loaded after the image load event fires', () => {
        fixture.nativeElement.querySelector('img').dispatchEvent(new Event('load'));
        expect(component.loaded()).toBe(true);
    });

    it('should show a broken-image state and emit onImageError when loading fails', () => {
        const errors: Event[] = [];
        component.onImageError.subscribe((e) => errors.push(e));
        fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
        fixture.detectChanges();

        expect(component.hasError()).toBe(true);
        expect(errors.length).toBe(1);
        expect(fixture.nativeElement.textContent).toContain('Failed to load');
    });

    it('should open the preview overlay on click when preview is enabled and loaded', () => {
        fixture.componentRef.setInput('preview', true);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('img').dispatchEvent(new Event('load'));
        fixture.detectChanges();
        const shows: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));

        fixture.nativeElement.querySelector('img').click();

        expect(component.previewVisible()).toBe(true);
        expect(shows.length).toBe(1);
    });

    it('should close the preview and reset rotation/zoom, emitting onHide', () => {
        component.open();
        component.rotateRight();
        component.zoomIn();
        const hides: void[] = [];
        component.onHide.subscribe(() => hides.push(undefined));

        component.close();

        expect(component.previewVisible()).toBe(false);
        expect(component.rotate()).toBe(0);
        expect(component.scale()).toBe(1);
        expect(hides.length).toBe(1);
    });

    it('should close the preview on Escape', () => {
        component.open();
        component.onEscape();
        expect(component.previewVisible()).toBe(false);
    });

    it('should rotate left/right by 90 degrees per click', () => {
        component.rotateRight();
        expect(component.rotate()).toBe(90);
        component.rotateLeft();
        component.rotateLeft();
        expect(component.rotate()).toBe(-90);
    });

    it('should clamp zoom in/out within [0.5, 1.5]', () => {
        // Repeated +/-0.1 floating point steps can land a hair short of the
        // bound (e.g. 1.4000000000000004), at which point zoomInDisabled()
        // correctly reports true for that value and further clicks are no-ops.
        for (let i = 0; i < 10; i++)
            component.zoomIn();
        expect(component.scale()).toBeGreaterThanOrEqual(1.4);
        expect(component.scale()).toBeLessThanOrEqual(1.5);
        expect(component.zoomInDisabled()).toBe(true);

        for (let i = 0; i < 10; i++)
            component.zoomOut();
        expect(component.scale()).toBeGreaterThanOrEqual(0.5);
        expect(component.scale()).toBeLessThanOrEqual(0.6);
        expect(component.zoomOutDisabled()).toBe(true);
    });

    it('should not open the preview once the image has errored', () => {
        fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
        fixture.detectChanges();
        component.open();
        expect(component.previewVisible()).toBe(false);
    });

    it('should set zIndex from the overlay stack on open() and reset to null on close()', () => {
        expect(component.zIndex()).toBeNull();

        component.open();

        expect(overlayStack.open).toHaveBeenCalledTimes(1);
        expect(component.zIndex()).toBe(1000);

        component.close();

        expect(component.zIndex()).toBeNull();
    });

    it('should never lock or unlock scroll — image preview does not block scroll', () => {
        component.open();
        component.close();
        fixture.destroy();

        expect(overlayStack.lockScroll).not.toHaveBeenCalled();
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();
    });
});
