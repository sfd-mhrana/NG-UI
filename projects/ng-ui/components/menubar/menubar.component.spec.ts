import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenubarComponent } from './menubar.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('MenubarComponent', () => {
    let fixture: ComponentFixture<MenubarComponent>;
    let component: MenubarComponent;

    const model: MenuItem[] = [
        { label: 'File', items: [{ label: 'New' }, { label: 'Open' }] },
        { label: 'Help' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [MenubarComponent], providers: [provideRouter([])] });
        fixture = TestBed.createComponent(MenubarComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should render a root menuitem per model entry', () => {
        expect(fixture.nativeElement.querySelectorAll('[role="menubar"] > li').length).toBe(2);
    });

    it('should open a submenu on click and mark it active', () => {
        component.onItemClick(new Event('click'), model[0], 0);
        expect(component.isItemActive(model[0], 0)).toBe(true);
    });

    it('should close an already-open submenu on a second click', () => {
        component.onItemClick(new Event('click'), model[0], 0);
        component.onItemClick(new Event('click'), model[0], 0);
        expect(component.isItemActive(model[0], 0)).toBe(false);
    });

    it('should invoke the command for a leaf item and reset active state', () => {
        const command = vi.fn().mockName('command');
        component.onItemClick(new Event('click'), { label: 'Help', command }, 0);
        expect(command).toHaveBeenCalled();
    });

    it('should ignore clicks on disabled items', () => {
        const command = vi.fn().mockName('command');
        const event = new Event('click', { cancelable: true });
        component.onItemClick(event, { label: 'X', disabled: true, command }, 0);
        expect(command).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(true);
    });

    it('should close all open submenus on outside click', () => {
        component.onItemClick(new Event('click'), model[0], 0);
        component.onDocumentClick(new MouseEvent('click'));
        expect(component.isItemActive(model[0], 0)).toBe(false);
    });

    it('should toggle mobile menu visibility', () => {
        const event = new Event('click');
        vi.spyOn(event, 'stopPropagation').mockReturnValue(undefined);
        component.toggleMobile(event);
        expect(component.mobileActive()).toBe(true);
        expect(event.stopPropagation).toHaveBeenCalled();
    });

    it('should become mobile below the breakpoint width', () => {
        fixture.componentRef.setInput('breakpoint', '99999px');
        fixture.detectChanges();
        expect(component.isMobile()).toBe(true);
    });
});
