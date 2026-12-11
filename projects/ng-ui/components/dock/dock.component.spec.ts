import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DockComponent } from './dock.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('DockComponent', () => {
    let fixture: ComponentFixture<DockComponent>;
    let component: DockComponent;

    const model: MenuItem[] = [
        { label: 'Finder', icon: 'app-window' },
        { label: 'Safari', icon: 'globe' },
        { label: 'Locked', icon: 'lock', disabled: true },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [DockComponent] });
        fixture = TestBed.createComponent(DockComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    function buttons(): HTMLButtonElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('button'));
    }

    it('should render one button per visible item', () => {
        expect(buttons().length).toBe(3);
    });

    it('should scale the hovered item to 1.5 and its neighbors less', () => {
        component.onHover(1);
        expect(component.itemScale(1)).toBe(1.5);
        expect(component.itemScale(0)).toBe(1.25);
        expect(component.itemScale(2)).toBe(1.25);
    });

    it('should reset scale to 1 for all items when hover leaves', () => {
        component.onHover(1);
        component.onHoverLeave();
        expect(component.itemScale(0)).toBe(1);
    });

    it('should invoke the item command on click and ignore disabled items', () => {
        const command = vi.fn().mockName('command');
        component.onItemClick(new Event('click'), { label: 'x', command });
        expect(command).toHaveBeenCalled();

        const disabledCommand = vi.fn().mockName('disabledCommand');
        component.onItemClick(new Event('click'), { label: 'y', disabled: true, command: disabledCommand });
        expect(disabledCommand).not.toHaveBeenCalled();
    });

    it('should use vertical orientation for left/right position', () => {
        fixture.componentRef.setInput('position', 'left');
        fixture.detectChanges();
        expect(component.orientation()).toBe('vertical');
    });
});
