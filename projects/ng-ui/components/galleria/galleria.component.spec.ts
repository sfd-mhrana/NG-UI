import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GalleriaComponent, GalleriaItem } from './galleria.component';

describe('GalleriaComponent', () => {
    let fixture: ComponentFixture<GalleriaComponent>;
    let component: GalleriaComponent;

    const items: GalleriaItem[] = [
        { itemImageSrc: 'a.jpg' },
        { itemImageSrc: 'b.jpg' },
        { itemImageSrc: 'c.jpg' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [GalleriaComponent] });
        fixture = TestBed.createComponent(GalleriaComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('value', items);
        fixture.detectChanges();
    });

    it('should render nothing when value is empty', () => {
        fixture.componentRef.setInput('value', []);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="region"]')).toBeNull();
    });

    it('should render the active item as an image by default', () => {
        const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
        expect(img.src).toContain('a.jpg');
    });

    it('should advance and wrap only when circular is enabled', () => {
        component['setIndex'](2);
        component.next();
        expect(component.activeIndex()).toBe(2);

        fixture.componentRef.setInput('circular', true);
        fixture.detectChanges();
        component.next();
        expect(component.activeIndex()).toBe(0);
    });

    it('should go to the previous item and wrap when circular', () => {
        component.prev();
        expect(component.activeIndex()).toBe(0);

        fixture.componentRef.setInput('circular', true);
        fixture.detectChanges();
        component.prev();
        expect(component.activeIndex()).toBe(2);
    });

    it('should navigate via ArrowRight/ArrowLeft keydown', () => {
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(component.activeIndex()).toBe(1);
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(component.activeIndex()).toBe(0);
    });

    it('should disable forward/backward navigation at the boundaries when not circular', () => {
        expect(component.isBackwardDisabled()).toBe(true);
        expect(component.isForwardDisabled()).toBe(false);
        component['setIndex'](2);
        expect(component.isForwardDisabled()).toBe(true);
    });

    it('should not show the fullscreen dialog until opened', () => {
        fixture.componentRef.setInput('fullScreen', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('f-dialog')).toBeNull();
    });

    it('should show the fullscreen dialog once visible is true', () => {
        fixture.componentRef.setInput('fullScreen', true);
        fixture.componentRef.setInput('visible', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('f-dialog')).toBeTruthy();
    });

    it('should orient thumbnails as a column for left/right thumbnail positions', () => {
        fixture.componentRef.setInput('thumbnailsPosition', 'left');
        fixture.detectChanges();
        expect(component.isThumbVertical()).toBe(true);
        expect(component.containerFlexClass()).toBe('flex-row');
    });
});
