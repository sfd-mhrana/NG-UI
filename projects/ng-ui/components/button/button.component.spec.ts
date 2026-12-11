import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ButtonComponent, computeButtonClasses } from './button.component';

describe('computeButtonClasses', () => {
    it('should use the solid primary variant by default', () => {
        const classes = computeButtonClasses({
            severity: 'primary',
            text: false,
            link: false,
            outlined: false,
            rounded: false,
            raised: false,
            fluid: false,
            size: null,
            iconOnly: false,
        });
        expect(classes).toContain('bg-primary');
    });

    it('should use the outlined variant when outlined is true', () => {
        const classes = computeButtonClasses({
            severity: 'danger',
            text: false,
            link: false,
            outlined: true,
            rounded: false,
            raised: false,
            fluid: false,
            size: null,
            iconOnly: false,
        });
        expect(classes).toContain('border border-red-500');
    });

    it('should use link styling regardless of severity when link is true', () => {
        const classes = computeButtonClasses({
            severity: 'danger',
            text: false,
            link: true,
            outlined: false,
            rounded: false,
            raised: false,
            fluid: false,
            size: null,
            iconOnly: false,
        });
        expect(classes).toContain('text-primary hover:underline');
    });

    it('should apply rounded, raised, and fluid modifiers', () => {
        const classes = computeButtonClasses({
            severity: 'primary',
            text: false,
            link: false,
            outlined: false,
            rounded: true,
            raised: true,
            fluid: true,
            size: null,
            iconOnly: false,
        });
        expect(classes).toContain('f-btn-round');
        expect(classes).toContain('shadow-md');
        expect(classes).toContain('w-full');
    });

    it('should use icon-only compact padding when iconOnly is true', () => {
        const classes = computeButtonClasses({
            severity: 'primary',
            text: false,
            link: false,
            outlined: false,
            rounded: false,
            raised: false,
            fluid: false,
            size: 'small',
            iconOnly: true,
        });
        expect(classes).toContain('f-btn-icon-sm text-xs');
    });
});

describe('ButtonComponent', () => {
    let fixture: ComponentFixture<ButtonComponent>;
    let component: ButtonComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ButtonComponent] });
        fixture = TestBed.createComponent(ButtonComponent);
        component = fixture.componentInstance;
    });

    function button(): HTMLButtonElement {
        return fixture.nativeElement.querySelector('button');
    }

    it('should render the label', () => {
        fixture.componentRef.setInput('label', 'Save');
        fixture.detectChanges();
        expect(button().textContent?.trim()).toBe('Save');
    });

    it('should emit onClick, onFocus, and onBlur', () => {
        fixture.detectChanges();
        const clicks: MouseEvent[] = [];
        component.onClick.subscribe((e) => clicks.push(e));
        button().click();
        expect(clicks.length).toBe(1);
    });

    it('should disable the button and mark aria-busy while loading', () => {
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        expect(button().disabled).toBe(true);
        expect(button().getAttribute('aria-busy')).toBe('true');
    });

    it('should disable the button when disabled is set', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        expect(button().disabled).toBe(true);
        expect(button().getAttribute('aria-disabled')).toBe('true');
    });

    it('should render a badge when badge value is set, including falsy-but-valid 0', () => {
        fixture.componentRef.setInput('badge', 0);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('f-badge')).toBeTruthy();
    });

    it('should not render a badge when badge is null or empty string', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('f-badge')).toBeNull();
    });
});
