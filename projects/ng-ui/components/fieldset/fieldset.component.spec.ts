import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldsetComponent } from './fieldset.component';

describe('FieldsetComponent', () => {
    let fixture: ComponentFixture<FieldsetComponent>;
    let component: FieldsetComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [FieldsetComponent] });
        fixture = TestBed.createComponent(FieldsetComponent);
        component = fixture.componentInstance;
    });

    it('should render the legend text', () => {
        fixture.componentRef.setInput('legend', 'Details');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('legend').textContent.trim()).toBe('Details');
    });

    it('should not be a button role when not toggleable', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('legend').getAttribute('role')).toBeNull();
    });

    it('should toggle collapsed state on legend click when toggleable, emitting before/after events', () => {
        fixture.componentRef.setInput('toggleable', true);
        fixture.detectChanges();
        const before: {
            collapsed: boolean;
        }[] = [];
        const after: {
            collapsed: boolean;
        }[] = [];
        component.onBeforeToggle.subscribe((e) => before.push(e));
        component.onAfterToggle.subscribe((e) => after.push(e));

        fixture.nativeElement.querySelector('legend').click();
        fixture.detectChanges();

        expect(component.collapsed()).toBe(true);
        expect(before).toEqual([{ collapsed: false }]);
        expect(after).toEqual([{ collapsed: true }]);
        expect(fixture.nativeElement.querySelector('legend').getAttribute('aria-expanded')).toBe('false');
    });

    it('should not toggle on click when not toggleable', () => {
        fixture.detectChanges();
        fixture.nativeElement.querySelector('legend').click();
        expect(component.collapsed()).toBe(false);
    });

    it('should toggle via the Space key when toggleable', () => {
        fixture.componentRef.setInput('toggleable', true);
        fixture.detectChanges();
        const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
        component.onSpace(event);
        expect(component.collapsed()).toBe(true);
        expect(event.defaultPrevented).toBe(true);
    });

    it('should mark the content region aria-hidden when collapsed', () => {
        component.collapsed.set(true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="region"]').getAttribute('aria-hidden')).toBe('true');
    });
});
