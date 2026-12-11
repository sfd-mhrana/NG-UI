import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { OverlayStackService } from './overlay-stack.service';

describe('OverlayStackService', () => {
    let service: OverlayStackService;

    beforeEach(() => {
        TestBed.configureTestingModule({});
        service = TestBed.inject(OverlayStackService);
        document.body.style.overflow = '';
    });

    afterEach(() => {
        document.body.style.overflow = '';
    });

    describe('open()', () => {
        it('should start at 1000', () => {
            expect(service.open()).toBe(1000);
        });

        it('should return strictly increasing values, 2 apart, on each call', () => {
            expect([service.open(), service.open(), service.open()]).toEqual([1000, 1002, 1004]);
        });

        it('should never decrement or reuse a z-index once handed out', () => {
            const zIndexes = Array.from({ length: 20 }, () => service.open());
            const uniqueSorted = [...new Set(zIndexes)].sort((a, b) => a - b);
            expect(zIndexes).toEqual(uniqueSorted);
        });

        it('should leave a gap between overlays so a mask can sit one below its panel', () => {
            const a = service.open();
            const b = service.open();
            expect(b - a).toBe(2);
            expect(b - 1).toBeGreaterThan(a);
        });

        it('should not affect scroll locking', () => {
            service.open();
            expect(document.body.style.overflow).toBe('');
        });

        it('should be shared as a root singleton so nested overlays stack', () => {
            const other = TestBed.inject(OverlayStackService);
            expect(other).toBe(service);
            expect(service.open()).toBe(1000);
            expect(other.open()).toBe(1002);
        });
    });

    describe('lockScroll() / unlockScroll()', () => {
        it('should set body overflow to hidden on the first lock', () => {
            service.lockScroll();
            expect(document.body.style.overflow).toBe('hidden');
        });

        it('should not re-stack the style on repeated locks', () => {
            service.lockScroll();
            service.lockScroll();
            service.lockScroll();
            expect(document.body.style.overflow).toBe('hidden');
        });

        it('should keep scroll locked while any lock is still outstanding', () => {
            service.lockScroll();
            service.lockScroll();
            service.unlockScroll();
            expect(document.body.style.overflow).toBe('hidden');
        });

        it('should clear overflow only once the lock count reaches zero', () => {
            service.lockScroll();
            service.lockScroll();
            service.unlockScroll();
            expect(document.body.style.overflow).toBe('hidden');
            service.unlockScroll();
            expect(document.body.style.overflow).toBe('');
        });

        it('should not throw or go negative when unlocking with no matching lock', () => {
            expect(() => service.unlockScroll()).not.toThrow();
            expect(() => service.unlockScroll()).not.toThrow();
            expect(document.body.style.overflow).toBe('');
            service.lockScroll();
            expect(document.body.style.overflow).toBe('hidden');
            service.unlockScroll();
            expect(document.body.style.overflow).toBe('');
        });

        it('should re-lock after a full unlock cycle', () => {
            service.lockScroll();
            service.unlockScroll();
            service.lockScroll();
            expect(document.body.style.overflow).toBe('hidden');
        });

        it('should only overwrite the overflow style when transitioning from zero locks', () => {
            service.lockScroll();
            document.body.style.overflow = 'clip';
            service.lockScroll();
            expect(document.body.style.overflow).toBe('clip');
        });

        it('should write to the injected DOCUMENT body', () => {
            const doc = TestBed.inject(DOCUMENT);
            service.lockScroll();
            expect(doc.body.style.overflow).toBe('hidden');
        });
    });
});
