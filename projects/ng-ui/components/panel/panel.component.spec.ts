import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanelComponent } from './panel.component';

describe('PanelComponent', () => {
    let fixture: ComponentFixture<PanelComponent>;
    let component: PanelComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [PanelComponent] });
        fixture = TestBed.createComponent(PanelComponent);
        component = fixture.componentInstance;
    });

    it('should render the header text', () => {
        fixture.componentRef.setInput('header', 'Settings');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('span').textContent).toBe('Settings');
    });

    it('should not render a toggle button by default', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button')).toBeNull();
    });

    it('should toggle collapsed state and emit before/after events on header click', () => {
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

        fixture.nativeElement.querySelector('.cursor-pointer').click();

        expect(component.collapsed()).toBe(true);
        expect(before).toEqual([{ collapsed: false }]);
        expect(after).toEqual([{ collapsed: true }]);
    });

    it('should toggle via the icon button without double-toggling from bubbling', () => {
        fixture.componentRef.setInput('toggleable', true);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('button').click();
        expect(component.collapsed()).toBe(true);
    });

    it('should mark the content region aria-hidden when collapsed', () => {
        component.collapsed.set(true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="region"]').getAttribute('aria-hidden')).toBe('true');
    });
});
