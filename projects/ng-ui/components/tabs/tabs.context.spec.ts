import { TabsContext } from './tabs.context';

describe('TabsContext', () => {
    let context: TabsContext;

    beforeEach(() => {
        context = new TabsContext();
    });

    it('should default active to 0 and scrollable to false', () => {
        expect(context.active()).toBe(0);
        expect(context.scrollable()).toBe(false);
    });

    it('should update active via setActive', () => {
        context.setActive('tab-2');
        expect(context.active()).toBe('tab-2');
    });

    it('should update scrollable via setScrollable', () => {
        context.setScrollable(true);
        expect(context.scrollable()).toBe(true);
    });
});
