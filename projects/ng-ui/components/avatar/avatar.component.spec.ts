import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarComponent } from './avatar.component';

describe('AvatarComponent', () => {
    let fixture: ComponentFixture<AvatarComponent>;
    let component: AvatarComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [AvatarComponent] });
        fixture = TestBed.createComponent(AvatarComponent);
        component = fixture.componentInstance;
    });

    function root(): HTMLElement {
        return fixture.nativeElement.querySelector('div');
    }

    it('should render the label when no image or icon is set', () => {
        fixture.componentRef.setInput('label', 'JD');
        fixture.detectChanges();
        expect(root().textContent?.trim()).toBe('JD');
    });

    it('should render an icon when icon is set and no image', () => {
        fixture.componentRef.setInput('icon', 'user');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
    });

    it('should render an image when image is set', () => {
        fixture.componentRef.setInput('image', 'http://example.com/a.png');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('img')).toBeTruthy();
    });

    it('should fall back to icon and emit onImageError when the image fails to load', () => {
        fixture.componentRef.setInput('image', 'bad-url.png');
        fixture.componentRef.setInput('icon', 'user');
        fixture.detectChanges();
        const emitted: Event[] = [];
        component.onImageError.subscribe((e) => emitted.push(e));

        const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
        img.dispatchEvent(new Event('error'));
        fixture.detectChanges();

        expect(component.imageLoadFailed()).toBe(true);
        expect(emitted.length).toBe(1);
        expect(fixture.nativeElement.querySelector('img')).toBeNull();
        expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
    });

    it('should reset imageLoadFailed when the image input changes', () => {
        fixture.componentRef.setInput('image', 'bad.png');
        fixture.detectChanges();
        component.onImgError(new Event('error'));
        expect(component.imageLoadFailed()).toBe(true);

        fixture.componentRef.setInput('image', 'good.png');
        fixture.detectChanges();
        expect(component.imageLoadFailed()).toBe(false);
    });

    it('should apply circle shape and size classes', () => {
        fixture.componentRef.setInput('shape', 'circle');
        fixture.componentRef.setInput('size', 'large');
        fixture.detectChanges();
        expect(component.classes()).toContain('rounded-full');
        expect(component.classes()).toContain('w-12 h-12');
    });

    it('should apply a solid background color when color is set without an image', () => {
        fixture.componentRef.setInput('color', 'rgb(255, 0, 0)');
        fixture.detectChanges();
        expect(root().style.backgroundColor).toBe('rgb(255, 0, 0)');
    });
});
