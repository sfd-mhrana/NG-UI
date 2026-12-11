import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScrollTopComponent } from './scrolltop.component';

describe('ScrollTopComponent', () => {
    let fixture: ComponentFixture<ScrollTopComponent>;
    let component: ScrollTopComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ScrollTopComponent] });
        fixture = TestBed.createComponent(ScrollTopComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        window.scrollTo(0, 0);
    });

    it('should be hidden below the scroll threshold', () => {
        expect(component.visible()).toBe(false);
    });

    it('should call window.scrollTo with the configured behavior when clicked', () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockReturnValue(undefined);
        fixture.nativeElement.querySelector('button').click();
        const args: unknown[] = vi.mocked(scrollToSpy).mock.lastCall!;
        expect(args).toEqual([{ top: 0, behavior: 'smooth' }]);
    });

    it('should use a sticky position class when target is parent', () => {
        fixture.componentRef.setInput('target', 'parent');
        fixture.detectChanges();
        expect(component.buttonClass()).toContain('sticky');
    });

    it('should use a fixed position class by default (target=window)', () => {
        expect(component.buttonClass()).toContain('fixed');
    });

    it('should set aria-label from buttonAriaLabel', () => {
        fixture.componentRef.setInput('buttonAriaLabel', 'Back to top');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button').getAttribute('aria-label')).toBe('Back to top');
    });
});
