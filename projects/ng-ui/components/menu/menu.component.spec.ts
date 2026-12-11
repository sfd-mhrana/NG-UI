import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuComponent } from './menu.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('MenuComponent', () => {
    let fixture: ComponentFixture<MenuComponent>;
    let component: MenuComponent;

    const model: MenuItem[] = [{ label: 'Edit' }, { label: 'Delete', disabled: true }];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [MenuComponent], providers: [provideRouter([])] });
        fixture = TestBed.createComponent(MenuComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should render inline (non-popup) by default', () => {
        expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeTruthy();
    });

    it('should hide a popup menu until shown', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
    });

    it('should show a popup menu and emit onShow', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        const shows: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));

        component.show();
        fixture.detectChanges();

        expect(component.visible()).toBe(true);
        expect(shows.length).toBe(1);
    });

    it('should toggle a popup menu open and closed', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        component.toggle();
        expect(component.visible()).toBe(true);
        component.toggle();
        expect(component.visible()).toBe(false);
    });

    it('should invoke the item command on click and hide when popup', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        component.show();
        const command = vi.fn().mockName('command');

        component.onItemClick(new Event('click'), { label: 'Edit', command });

        expect(command).toHaveBeenCalled();
        expect(component.visible()).toBe(false);
    });

    it('should ignore clicks on disabled items', () => {
        const command = vi.fn().mockName('command');
        const event = new Event('click', { cancelable: true });
        component.onItemClick(event, { label: 'Delete', disabled: true, command });
        expect(command).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(true);
    });

    it('should detect grouped models', () => {
        fixture.componentRef.setInput('model', [{ label: 'Group', items: [{ label: 'A' }] }]);
        fixture.detectChanges();
        expect(component.hasGroups()).toBe(true);
    });

    it('should hide on outside document click while popup and visible', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        component.show();
        (component as unknown as {
            _openedAt: number;
        })['_openedAt'] = 0;

        component.onDocumentClick(new MouseEvent('click'));

        expect(component.visible()).toBe(false);
    });
});
