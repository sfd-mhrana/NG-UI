import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MenuItem, MenuItemCommandEvent } from '../../interfaces/menu-item';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { ContextMenuComponent } from '../contextmenu/contextmenu.component';
import { MegaMenuComponent } from '../megamenu/megamenu.component';
import { MenuComponent } from '../menu/menu.component';
import { MenubarComponent } from '../menubar/menubar.component';
import { PanelMenuComponent } from '../panelmenu/panelmenu.component';
import { TieredMenuComponent } from '../tieredmenu/tieredmenu.component';

interface MenuCase {
  name: string;
  type: Type<unknown>;
  wrap?: (items: MenuItem[]) => MenuItem[];
  open?: (instance: unknown) => void;
}

const CASES: MenuCase[] = [
  { name: 'MenuComponent', type: MenuComponent },
  { name: 'MenubarComponent', type: MenubarComponent },
  { name: 'TieredMenuComponent', type: TieredMenuComponent },
  { name: 'MegaMenuComponent', type: MegaMenuComponent },
  { name: 'BreadcrumbComponent', type: BreadcrumbComponent },
  {
    name: 'PanelMenuComponent',
    type: PanelMenuComponent,
    wrap: items => [{ label: 'Root', expanded: true, items }],
  },
  {
    name: 'ContextMenuComponent',
    type: ContextMenuComponent,
    open: instance => (instance as ContextMenuComponent).show(new MouseEvent('contextmenu')),
  },
];

describe.each(CASES)('disabled menu links — $name', ({ type, wrap, open }) => {
  let fixture: ComponentFixture<unknown>;
  let router: Router;
  let command: ReturnType<typeof vi.fn<(e: MenuItemCommandEvent) => void>>;

  const findLink = (label: string): HTMLAnchorElement =>
    Array.from(fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>).find(
      a => a.textContent?.trim() === label,
    )!;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [type],
      providers: [provideRouter([{ path: 'target', children: [] }])],
    });
    command = vi.fn<(e: MenuItemCommandEvent) => void>().mockName('command');
    const items: MenuItem[] = [
      { label: 'Route', routerLink: '/target', disabled: true, command },
      { label: 'External', url: '/target', disabled: true, command },
    ];
    fixture = TestBed.createComponent(type);
    fixture.componentRef.setInput('model', wrap ? wrap(items) : items);
    fixture.detectChanges();
    open?.(fixture.componentInstance);
    fixture.detectChanges();
    router = TestBed.inject(Router);
  });

  it('should render disabled links without an href', () => {
    expect(findLink('Route').hasAttribute('href')).toBe(false);
    expect(findLink('External').hasAttribute('href')).toBe(false);
  });

  it('should not navigate or run the command when a disabled routerLink item is clicked', async () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    findLink('Route').dispatchEvent(event);
    await fixture.whenStable();
    expect(event.defaultPrevented).toBe(true);
    expect(router.url).toBe('/');
    expect(command).not.toHaveBeenCalled();
  });

  it('should prevent default and skip the command when a disabled url item is clicked', () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    findLink('External').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(command).not.toHaveBeenCalled();
  });
});
