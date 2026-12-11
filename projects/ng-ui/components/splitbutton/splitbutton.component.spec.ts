import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SplitButtonComponent } from './splitbutton.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('SplitButtonComponent', () => {
    let fixture: ComponentFixture<SplitButtonComponent>;
    let component: SplitButtonComponent;

    const model: MenuItem[] = [{ label: 'Save as...' }, { label: 'Delete', disabled: true }];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [SplitButtonComponent] });
        fixture = TestBed.createComponent(SplitButtonComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('label', 'Save');
        fixture.componentRef.setInput('model', model);
        fixture.componentRef.setInput('appendTo', 'self');
        fixture.detectChanges();
    });

    it('should render the main button label', () => {
        expect(fixture.nativeElement.textContent).toContain('Save');
    });

    it('should emit onClick when the main button is clicked', () => {
        const clicks: unknown[] = [];
        component.onClick.subscribe((e) => clicks.push(e));
        fixture.nativeElement.querySelector('f-button button').click();
        expect(clicks.length).toBe(1);
    });

    it('should toggle the dropdown menu open and closed', () => {
        const buttons = fixture.nativeElement.querySelectorAll('button');
        const dropdownButton = buttons[buttons.length - 1];
        dropdownButton.click();
        expect(component.open()).toBe(true);
        dropdownButton.click();
        expect(component.open()).toBe(false);
    });

    it('should invoke the item command and close on item click', () => {
        const command = vi.fn().mockName('command');
        component.onItemClick(new Event('click'), { label: 'X', command });
        expect(command).toHaveBeenCalled();
        expect(component.open()).toBe(false);
    });

    it('should close the menu on outside click', () => {
        component.toggleMenu(new MouseEvent('click'));
        component.onDocumentClick(new MouseEvent('click'));
        expect(component.open()).toBe(false);
    });

    it('should close the menu on Escape from the dropdown button', () => {
        component.toggleMenu(new MouseEvent('click'));
        component.onDropdownButtonKeydown(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(component.open()).toBe(false);
    });

    it('should not render a divider border for outlined/text dropdown buttons', () => {
        fixture.componentRef.setInput('outlined', true);
        fixture.detectChanges();
        expect(component.dropdownClass()).not.toContain('border-l border-white/20');
    });
});
