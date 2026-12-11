import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MegaMenuComponent } from './megamenu.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('MegaMenuComponent', () => {
    let fixture: ComponentFixture<MegaMenuComponent>;
    let component: MegaMenuComponent;

    const model: MenuItem[] = [
        {
            label: 'Products',
            items: [{ label: 'Col 1', items: [{ label: 'Item A' }] }, { label: 'Col 2', items: [{ label: 'Item B' }] }],
        },
        { label: 'About' },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [MegaMenuComponent], providers: [provideRouter([])] });
        fixture = TestBed.createComponent(MegaMenuComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should open a mega panel on root click', () => {
        component.onRootClick(new Event('click'), model[0]);
        expect(component.activeItem()).toBe(model[0]);
    });

    it('should close the panel on a second click of the same root item', () => {
        component.onRootClick(new Event('click'), model[0]);
        component.onRootClick(new Event('click'), model[0]);
        expect(component.activeItem()).toBeNull();
    });

    it('should invoke a leaf command and close', () => {
        const command = vi.fn().mockName('command');
        component.onLeafClick(new Event('click'), { label: 'X', command });
        expect(command).toHaveBeenCalled();
        expect(component.activeItem()).toBeNull();
    });

    it('should ignore a disabled root item', () => {
        const event = new Event('click', { cancelable: true });
        component.onRootClick(event, { label: 'X', disabled: true });
        expect(component.activeItem()).toBeNull();
        expect(event.defaultPrevented).toBe(true);
    });

    it('should compute a grid-template-columns string from the column count', () => {
        expect(component.gridTemplateColumns(model[0])).toBe('repeat(2, minmax(10rem, 1fr))');
    });

    it('should toggle and track mobile-expanded items independently', () => {
        const child = model[0];
        expect(component.isMobileExpanded(child)).toBe(false);
        component.onMobileItemClick(new Event('click'), child);
        expect(component.isMobileExpanded(child)).toBe(true);
        component.onMobileItemClick(new Event('click'), child);
        expect(component.isMobileExpanded(child)).toBe(false);
    });

    it('should toggle the mobile menu open state', () => {
        const event = new Event('click');
        vi.spyOn(event, 'stopPropagation').mockReturnValue(undefined);
        component.toggleMobile(event);
        expect(component.mobileOpen()).toBe(true);
    });

    it('should close everything on outside document click', () => {
        component.onRootClick(new Event('click'), model[0]);
        component.onDocumentClick(new MouseEvent('click'));
        expect(component.activeItem()).toBeNull();
        expect(component.mobileOpen()).toBe(false);
    });
});
