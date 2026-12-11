import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PopoverComponent } from './popover.component';

describe('PopoverComponent', () => {
    let fixture: ComponentFixture<PopoverComponent>;
    let component: PopoverComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [PopoverComponent] });
        fixture = TestBed.createComponent(PopoverComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should not render the panel until shown', () => {
        expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    });

    it('should show the panel and emit onShow', () => {
        const shows: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));
        const anchor = document.createElement('button');

        component.show({ target: anchor } as unknown as Event);
        fixture.detectChanges();

        expect(component.visible()).toBe(true);
        expect(shows.length).toBe(1);
    });

    it('should toggle open then closed on repeated calls', () => {
        const anchor = document.createElement('button');
        const event = { target: anchor } as unknown as Event;

        component.toggle(event);
        expect(component.visible()).toBe(true);
        component.toggle(event);
        expect(component.visible()).toBe(false);
    });

    it('should hide and emit onHide', () => {
        component.show({ target: document.createElement('button') } as unknown as Event);
        fixture.detectChanges();
        const hides: void[] = [];
        component.onHide.subscribe(() => hides.push(undefined));

        component.hide();

        expect(component.visible()).toBe(false);
        expect(hides.length).toBe(1);
    });

    it('should hide on Escape', () => {
        component.show({ target: document.createElement('button') } as unknown as Event);
        component.onEscape();
        expect(component.visible()).toBe(false);
    });

    it('should render a close icon button when showCloseIcon is true', () => {
        fixture.componentRef.setInput('showCloseIcon', true);
        fixture.detectChanges();
        component.show({ target: document.createElement('button') } as unknown as Event);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button')).toBeTruthy();
    });

    it('should not hide on outside click when dismissable is false', () => {
        fixture.componentRef.setInput('dismissable', false);
        fixture.detectChanges();
        const anchor = document.createElement('button');
        component.show({ target: anchor } as unknown as Event);

        component.onDocumentClick(new MouseEvent('click'));

        expect(component.visible()).toBe(true);
    });

    it('should use absolute positioning classes when appendTo is self', () => {
        fixture.componentRef.setInput('appendTo', 'self');
        fixture.detectChanges();
        expect(component.panelClass()).toContain('absolute');
    });
});
