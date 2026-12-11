import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TieredMenuComponent } from './tieredmenu.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('TieredMenuComponent', () => {
    let fixture: ComponentFixture<TieredMenuComponent>;
    let component: TieredMenuComponent;

    const items: MenuItem[] = [
        { label: 'File', items: [{ label: 'New' }, { label: 'Open' }] },
        { label: 'Edit', items: [{ label: 'Undo' }] },
        { separator: true },
        { label: 'View' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [TieredMenuComponent],
            providers: [provideRouter([])],
        });
        fixture = TestBed.createComponent(TieredMenuComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', items);
        fixture.detectChanges();
    });

    it('should create and render top-level items', () => {
        const labels = Array.from(fixture.nativeElement.querySelectorAll('[role="menuitem"]')).map((el: unknown) => (el as HTMLElement).textContent?.trim());
        expect(labels).toContain('File');
        expect(labels).toContain('View');
    });

    it('should render as a relative inline block when not popup', () => {
        expect(component.containerClass()).toContain('relative inline-block');
    });

    it('should render as fixed when popup is true', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        expect(component.containerClass()).toContain('fixed');
    });

    it('should not render container when popup is true and not visible', () => {
        fixture.componentRef.setInput('popup', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="menuitem"]')).toBeFalsy();
    });

    it('should show() and emit onShow, then hide() and emit onHide', () => {
        const popupFixture = TestBed.createComponent(TieredMenuComponent);
        popupFixture.componentRef.setInput('model', items);
        popupFixture.componentRef.setInput('popup', true);
        popupFixture.detectChanges();
        const popupComponent = popupFixture.componentInstance;

        const shows: void[] = [];
        const hides: void[] = [];
        popupComponent.onShow.subscribe(() => shows.push(undefined));
        popupComponent.onHide.subscribe(() => hides.push(undefined));

        popupComponent.show();
        expect(popupComponent.visible()).toBe(true);
        expect(shows.length).toBe(1);

        popupComponent.hide();
        expect(popupComponent.visible()).toBe(false);
        expect(hides.length).toBe(1);
    });

    it('should toggle() between show and hide', () => {
        component.toggle();
        expect(component.visible()).toBe(true);
        component.toggle();
        expect(component.visible()).toBe(false);
    });

    it('should activate a submenu item path on mouseenter', () => {
        const li = fixture.nativeElement.querySelector('[role="none"]');
        li.dispatchEvent(new MouseEvent('mouseenter'));
        fixture.detectChanges();
        expect(component.isItemActive(items[0], 0)).toBe(true);
    });

    it('should toggle a submenu item path on click and call command on leaf items', () => {
        const commandSpy = vi.fn().mockName('command');
        const leafItems: MenuItem[] = [{ label: 'Save', command: commandSpy }];
        fixture.componentRef.setInput('model', leafItems);
        fixture.detectChanges();

        const button: HTMLElement = fixture.nativeElement.querySelector('[role="menuitem"]');
        button.click();
        expect(commandSpy).toHaveBeenCalled();
    });

    it('should navigate submenu path with ArrowRight then collapse with ArrowLeft', () => {
        const button: HTMLElement = fixture.nativeElement.querySelector('[role="menuitem"]');
        button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
        fixture.detectChanges();
        expect(component.isItemActive(items[0], 0)).toBe(true);

        // ArrowLeft is a no-op at level 0 (nothing to collapse back to) — it only
        // collapses when fired on a rendered submenu item one level deeper.
        const submenuItem: HTMLElement = fixture.nativeElement.querySelector('[data-level="1"]');
        submenuItem.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
        expect(component.isItemActive(items[0], 0)).toBe(false);
    });

    it('should ignore ArrowRight on a disabled or leaf item', () => {
        const leafItems: MenuItem[] = [{ label: 'Save' }];
        fixture.componentRef.setInput('model', leafItems);
        fixture.detectChanges();
        const button: HTMLElement = fixture.nativeElement.querySelector('[role="menuitem"]');
        button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
        expect(component.isItemActive(leafItems[0], 0)).toBe(false);
    });
});
