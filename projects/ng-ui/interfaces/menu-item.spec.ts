import { MenuItem, MenuItemCommandEvent } from './menu-item';

describe('menu-item interfaces', () => {
    it('should support nested items and an id-keyed extra data bag', () => {
        const item: MenuItem = {
            label: 'Parent',
            icon: 'pi pi-folder',
            items: [{ label: 'Child', routerLink: '/child' }],
            customProp: 'extra',
        };

        expect(item.items?.length).toBe(1);
        expect(item.items?.[0].label).toBe('Child');
        expect(item['customProp']).toBe('extra');
    });

    it('should invoke command with the originating event and the item itself', () => {
        const command = vi.fn().mockName('command');
        const item: MenuItem = { label: 'Clickable', command };
        const event: MenuItemCommandEvent = { originalEvent: new MouseEvent('click'), item };

        item.command?.(event);

        expect(command).toHaveBeenCalledWith(event);
    });

    it('should accept a routerLink as either a string or a segment array', () => {
        const single: MenuItem = { label: 'One', routerLink: '/one' };
        const segments: MenuItem = { label: 'Two', routerLink: ['/two', 'sub'] };
        expect(single.routerLink).toBe('/one');
        expect(segments.routerLink).toEqual(['/two', 'sub']);
    });

    it('should model separators, hidden and disabled items with optional flags', () => {
        const items: MenuItem[] = [
            { label: 'A' },
            { separator: true },
            { label: 'Hidden', visible: false },
            { label: 'Off', disabled: true },
        ];
        expect(items.filter((i) => i.visible !== false && !i.separator).map((i) => i.label)).toEqual(['A', 'Off']);
        expect(items[0].command).toBeUndefined();
    });

    it('should allow a command event without an original event', () => {
        const command = vi.fn();
        const item: MenuItem = { command };
        item.command?.({ item });
        expect(command).toHaveBeenCalledWith({ item });
    });
});
