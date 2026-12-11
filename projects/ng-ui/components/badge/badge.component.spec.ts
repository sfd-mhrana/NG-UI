import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
    let fixture: ComponentFixture<BadgeComponent>;
    let component: BadgeComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [BadgeComponent] });
        fixture = TestBed.createComponent(BadgeComponent);
        component = fixture.componentInstance;
    });

    function p(): HTMLElement {
        return fixture.nativeElement.querySelector('p');
    }

    it('should render the value text', () => {
        fixture.componentRef.setInput('value', 5);
        fixture.detectChanges();
        expect(p().textContent?.trim()).toBe('5');
    });

    it('should be a dot with no aria-label when value is null or empty', () => {
        fixture.detectChanges();
        expect(component.isDot()).toBe(true);
        expect(p().hasAttribute('aria-label')).toBe(false);
        expect(component.classes()).toContain('w-2 h-2');
    });

    it('should set aria-label to the string value when not a dot', () => {
        fixture.componentRef.setInput('value', 3);
        fixture.detectChanges();
        expect(p().getAttribute('aria-label')).toBe('3');
    });

    it('should map severity to the corresponding color classes', () => {
        fixture.componentRef.setInput('value', 1);
        fixture.componentRef.setInput('severity', 'danger');
        fixture.detectChanges();
        expect(component.classes()).toContain('bg-red-500');
    });

    it('should map size to the corresponding dimension classes', () => {
        fixture.componentRef.setInput('value', 1);
        fixture.componentRef.setInput('size', 'large');
        fixture.detectChanges();
        expect(component.classes()).toContain('min-w-6 h-6 text-sm');
    });

    it('should hide the host when disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.style.display).toBe('none');
    });
});
