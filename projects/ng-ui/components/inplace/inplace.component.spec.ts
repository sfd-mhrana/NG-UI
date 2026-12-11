import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InplaceComponent } from './inplace.component';

describe('InplaceComponent', () => {
    let fixture: ComponentFixture<InplaceComponent>;
    let component: InplaceComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [InplaceComponent] });
        fixture = TestBed.createComponent(InplaceComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should start inactive with role button and a tabindex', () => {
        const trigger = fixture.nativeElement.querySelector('[role="button"]');
        expect(trigger).toBeTruthy();
        expect(trigger.getAttribute('tabindex')).toBe('0');
    });

    it('should activate on click and emit onActivate', () => {
        const activated: void[] = [];
        component.onActivate.subscribe(() => activated.push(undefined));
        fixture.nativeElement.querySelector('[role="button"]').click();
        expect(component.active()).toBe(true);
        expect(activated.length).toBe(1);
    });

    it('should not activate when disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.open();
        expect(component.active()).toBe(false);
    });

    it('should close and emit onDeactivate', () => {
        component.open();
        fixture.detectChanges();
        const deactivated: void[] = [];
        component.onDeactivate.subscribe(() => deactivated.push(undefined));

        fixture.nativeElement.querySelector('[aria-label="Close"]').click();

        expect(component.active()).toBe(false);
        expect(deactivated.length).toBe(1);
    });

    it('should not render a close button when closable is false', () => {
        fixture.componentRef.setInput('closable', false);
        component.open();
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[aria-label="Close"]')).toBeNull();
    });

    it('should activate via the Space key', () => {
        const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
        component.onSpace(event);
        expect(component.active()).toBe(true);
        expect(event.defaultPrevented).toBe(true);
    });
});
