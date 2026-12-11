import { AccordionContext, AccordionPanelCtx } from './accordion.context';

describe('AccordionContext', () => {
    it('should generate a unique id per instance', () => {
        const a = new AccordionContext();
        const b = new AccordionContext();
        expect(a.id).not.toBe(b.id);
    });

    it('should report isOpen based on tracked values', () => {
        const ctx = new AccordionContext();
        ctx.setValues(['a', 'b']);
        expect(ctx.isOpen('a')).toBe(true);
        expect(ctx.isOpen('c')).toBe(false);
    });

    it('should default toggle to single-select replace behavior', () => {
        const ctx = new AccordionContext();
        ctx.toggle('a');
        expect(ctx.values()).toEqual(['a']);
        ctx.toggle('a');
        expect(ctx.values()).toEqual([]);
    });

    it('should delegate toggle to a custom toggle function when set', () => {
        const ctx = new AccordionContext();
        const calls: (string | number)[] = [];
        ctx.setToggleFn((v) => calls.push(v));
        ctx.toggle('x');
        expect(calls).toEqual(['x']);
    });

    it('should track the multiple flag', () => {
        const ctx = new AccordionContext();
        expect(ctx.multiple()).toBe(false);
        ctx.setMultiple(true);
        expect(ctx.multiple()).toBe(true);
    });

    it('should default to no open values', () => {
        const ctx = new AccordionContext();
        expect(ctx.values()).toEqual([]);
        expect(ctx.isOpen('')).toBe(false);
    });

    it('should distinguish numeric and string values', () => {
        const ctx = new AccordionContext();
        ctx.setValues([0]);
        expect(ctx.isOpen(0)).toBe(true);
        expect(ctx.isOpen('0')).toBe(false);
    });

    it('should replace the open set on default toggle of a different value', () => {
        const ctx = new AccordionContext();
        ctx.toggle('a');
        ctx.toggle('b');
        expect(ctx.values()).toEqual(['b']);
    });

    it('should not run the default toggle once a custom one is installed', () => {
        const ctx = new AccordionContext();
        ctx.setToggleFn(() => undefined);
        ctx.toggle('a');
        expect(ctx.values()).toEqual([]);
    });

    it('should prefix ids with f-accordion-', () => {
        expect(new AccordionContext().id).toMatch(/^f-accordion-\d+$/);
    });
});

describe('AccordionPanelCtx', () => {
    it('should default to closed, enabled, empty value', () => {
        const ctx = new AccordionPanelCtx();
        expect(ctx.open()).toBe(false);
        expect(ctx.disabled()).toBe(false);
        expect(ctx.value()).toBe('');
    });

    it('should toggle open state via default toggle function', () => {
        const ctx = new AccordionPanelCtx();
        ctx.toggle();
        expect(ctx.open()).toBe(true);
        ctx.toggle();
        expect(ctx.open()).toBe(false);
    });

    it('should not toggle when disabled', () => {
        const ctx = new AccordionPanelCtx();
        ctx.setDisabled(true);
        ctx.toggle();
        expect(ctx.open()).toBe(false);
    });

    it('should delegate toggle to a custom toggle function when set', () => {
        const ctx = new AccordionPanelCtx();
        let called = false;
        ctx.setToggleFn(() => (called = true));
        ctx.toggle();
        expect(called).toBe(true);
    });

    it('should set value and open explicitly', () => {
        const ctx = new AccordionPanelCtx();
        ctx.setValue('p1');
        ctx.setOpen(true);
        expect(ctx.value()).toBe('p1');
        expect(ctx.open()).toBe(true);
    });

    it('should not call a custom toggle function when disabled', () => {
        const ctx = new AccordionPanelCtx();
        const fn = vi.fn();
        ctx.setToggleFn(fn);
        ctx.setDisabled(true);
        ctx.toggle();
        expect(fn).not.toHaveBeenCalled();
        ctx.setDisabled(false);
        ctx.toggle();
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should accept a numeric value of 0', () => {
        const ctx = new AccordionPanelCtx();
        ctx.setValue(0);
        expect(ctx.value()).toBe(0);
    });
});
