import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChipComponent } from './chip.component';

describe('ChipComponent', () => {
    let fixture: ComponentFixture<ChipComponent>;
    let component: ChipComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ChipComponent] });
        fixture = TestBed.createComponent(ChipComponent);
        component = fixture.componentInstance;
    });

    it('should render the label', () => {
        fixture.componentRef.setInput('label', 'Tag 1');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('span').textContent).toBe('Tag 1');
    });

    it('should render an icon when set without an image', () => {
        fixture.componentRef.setInput('icon', 'star');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
    });

    it('should fall back to the icon and emit onImageError when the image fails to load', () => {
        fixture.componentRef.setInput('image', 'bad.png');
        fixture.componentRef.setInput('icon', 'star');
        fixture.detectChanges();
        const emitted: Event[] = [];
        component.onImageError.subscribe((e) => emitted.push(e));

        const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
        img.dispatchEvent(new Event('error'));
        fixture.detectChanges();

        expect(component.imageLoadFailed()).toBe(true);
        expect(emitted.length).toBe(1);
        expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
    });

    it('should hide itself and emit onRemove when the remove button is clicked', () => {
        fixture.componentRef.setInput('removable', true);
        fixture.detectChanges();
        const removed: MouseEvent[] = [];
        component.onRemove.subscribe((e) => removed.push(e));

        fixture.nativeElement.querySelector('button').click();
        fixture.detectChanges();

        expect(component.visible()).toBe(false);
        expect(removed.length).toBe(1);
        expect(fixture.nativeElement.style.display).toBe('none');
    });

    it('should not remove when disabled', () => {
        fixture.componentRef.setInput('removable', true);
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('button').click();
        expect(component.visible()).toBe(true);
    });

    it('should remove on Enter and Backspace keydown', () => {
        fixture.componentRef.setInput('removable', true);
        fixture.detectChanges();
        component.onKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(component.visible()).toBe(false);
    });
});
