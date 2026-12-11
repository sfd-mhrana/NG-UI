import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PanelMenuComponent } from './panelmenu.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('PanelMenuComponent', () => {
    let fixture: ComponentFixture<PanelMenuComponent>;
    let component: PanelMenuComponent;

    const model: MenuItem[] = [
        { label: 'A', items: [{ label: 'A1' }] },
        { label: 'B', items: [{ label: 'B1' }] },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [PanelMenuComponent], providers: [provideRouter([])] });
        fixture = TestBed.createComponent(PanelMenuComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should expand a panel on click', () => {
        component.onItemClick(new Event('click'), model[0], 0);
        expect(component.isExpanded(model[0])).toBe(true);
    });

    it('should collapse an expanded panel on a second click', () => {
        component.onItemClick(new Event('click'), model[0], 0);
        component.onItemClick(new Event('click'), model[0], 0);
        expect(component.isExpanded(model[0])).toBe(false);
    });

    it('should allow multiple open top-level panels by default', () => {
        component.onItemClick(new Event('click'), model[0], 0);
        component.onItemClick(new Event('click'), model[1], 0);
        expect(component.isExpanded(model[0])).toBe(true);
        expect(component.isExpanded(model[1])).toBe(true);
    });

    it('should close sibling top-level panels when multiple is false', () => {
        fixture.componentRef.setInput('multiple', false);
        fixture.detectChanges();
        component.onItemClick(new Event('click'), model[0], 0);
        component.onItemClick(new Event('click'), model[1], 0);
        expect(component.isExpanded(model[0])).toBe(false);
        expect(component.isExpanded(model[1])).toBe(true);
    });

    it('should invoke the command for a leaf item', () => {
        const command = vi.fn().mockName('command');
        component.onItemClick(new Event('click'), { label: 'Leaf', command }, 1);
        expect(command).toHaveBeenCalled();
    });

    it('should ignore clicks on disabled items', () => {
        const command = vi.fn().mockName('command');
        const event = new Event('click', { cancelable: true });
        component.onItemClick(event, { label: 'X', disabled: true, command }, 0);
        expect(command).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(true);
    });

    it('should seed initially-expanded items from the model on first load', () => {
        const seededFixture = TestBed.createComponent(PanelMenuComponent);
        const seededModel: MenuItem[] = [{ label: 'Seeded', expanded: true, items: [{ label: 'x' }] }];
        seededFixture.componentRef.setInput('model', seededModel);
        seededFixture.detectChanges();
        expect(seededFixture.componentInstance.isExpanded(seededModel[0])).toBe(true);
    });
});
