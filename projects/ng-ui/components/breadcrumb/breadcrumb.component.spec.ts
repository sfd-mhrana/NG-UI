import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreadcrumbComponent } from './breadcrumb.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('BreadcrumbComponent', () => {
    let fixture: ComponentFixture<BreadcrumbComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [BreadcrumbComponent],
            providers: [provideRouter([])],
        });
        fixture = TestBed.createComponent(BreadcrumbComponent);
    });

    it('should render a home icon link when home is set', () => {
        fixture.componentRef.setInput('home', { icon: 'home', url: '/' } as MenuItem);
        fixture.detectChanges();
        const links = fixture.nativeElement.querySelectorAll('a');
        expect(links.length).toBe(1);
    });

    it('should render model items as links or buttons with labels', () => {
        fixture.componentRef.setInput('model', [
            { label: 'Users', url: '/users' },
            { label: 'Detail' },
        ] as MenuItem[]);
        fixture.detectChanges();
        const items = fixture.nativeElement.querySelectorAll('li');
        expect(items.length).toBe(2);
        expect(items[1].querySelector('button')).toBeTruthy();
        expect(items[1].textContent?.trim()).toContain('Detail');
    });

    it('should mark the last item as aria-current page', () => {
        fixture.componentRef.setInput('model', [
            { label: 'Users', url: '/users' },
            { label: 'Detail', url: '/detail' },
        ] as MenuItem[]);
        fixture.detectChanges();
        const links = fixture.nativeElement.querySelectorAll('a');
        expect(links[links.length - 1].getAttribute('aria-current')).toBe('page');
    });

    it('should not invoke the command and should preventDefault when clicking a disabled item', () => {
        const command = vi.fn().mockName('command');
        fixture.componentRef.setInput('model', [
            { label: 'Locked', url: '/locked', disabled: true, command },
        ] as MenuItem[]);
        fixture.detectChanges();
        const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
        const event = new MouseEvent('click', { cancelable: true });
        link.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        expect(command).not.toHaveBeenCalled();
    });

    it('should invoke the item command on click when enabled', () => {
        const command = vi.fn().mockName('command');
        fixture.componentRef.setInput('model', [{ label: 'Reports', command }] as MenuItem[]);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('button').click();
        expect(command).toHaveBeenCalled();
    });
});
