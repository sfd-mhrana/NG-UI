import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ContextMenuComponent } from './contextmenu.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('ContextMenuComponent', () => {
    let fixture: ComponentFixture<ContextMenuComponent>;
    let component: ContextMenuComponent;

    const model: MenuItem[] = [
        { label: 'Copy' },
        { label: 'Edit', items: [{ label: 'Rename' }, { label: 'Duplicate' }] },
        { separator: true },
        { label: 'Delete', disabled: true },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ContextMenuComponent], providers: [provideRouter([])] });
        fixture = TestBed.createComponent(ContextMenuComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should be hidden until shown', () => {
        expect(component.visible()).toBe(false);
        expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
    });

    it('should show at the click position and emit onShow', () => {
        const shows: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));
        const event = new MouseEvent('contextmenu', { clientX: 50, clientY: 60 });
        vi.spyOn(event, 'preventDefault').mockReturnValue(undefined);

        component.show(event);
        fixture.detectChanges();

        expect(component.visible()).toBe(true);
        expect(component.x()).toBe(50);
        expect(component.y()).toBe(60);
        expect(shows.length).toBe(1);
        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('should hide and emit onHide', () => {
        component.show(new MouseEvent('contextmenu'));
        const hides: void[] = [];
        component.onHide.subscribe(() => hides.push(undefined));

        component.hide();

        expect(component.visible()).toBe(false);
        expect(hides.length).toBe(1);
    });

    it('should invoke a leaf item command on click and then hide', () => {
        const command = vi.fn().mockName('command');
        component.show(new MouseEvent('contextmenu'));
        fixture.detectChanges();

        component.onItemClick(new Event('click'), { label: 'Copy', command }, 0);

        expect(command).toHaveBeenCalled();
        expect(component.visible()).toBe(false);
    });

    it('should ignore clicks on disabled items', () => {
        const command = vi.fn().mockName('command');
        const event = new Event('click', { cancelable: true });
        component.onItemClick(event, { label: 'Delete', disabled: true, command }, 0);
        expect(command).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(true);
    });

    it('should open and close a submenu path when clicking a parent item with children', () => {
        const editItem = model[1];
        component.show(new MouseEvent('contextmenu'));
        fixture.detectChanges();

        component.onItemClick(new Event('click'), editItem, 0);
        expect(component.isItemActive(editItem, 0)).toBe(true);

        component.onItemClick(new Event('click'), editItem, 0);
        expect(component.isItemActive(editItem, 0)).toBe(false);
    });

    it('should close on an outside document click', () => {
        component.show(new MouseEvent('contextmenu'));
        fixture.detectChanges();

        component.onDocumentClick(new MouseEvent('click'));

        expect(component.visible()).toBe(false);
    });

    it('should trigger global show on any right-click when global is true', () => {
        fixture.componentRef.setInput('global', true);
        fixture.detectChanges();
        const event = new MouseEvent('contextmenu');
        component.onDocumentContextMenu(event);
        expect(component.visible()).toBe(true);
    });
});
