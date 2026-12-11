import { TestBed } from '@angular/core/testing';
import { ConfirmationService, UiConfirmation } from './confirmation.service';

describe('ConfirmationService', () => {
    let service: ConfirmationService;

    beforeEach(() => {
        service = new ConfirmationService();
    });

    it('should have no confirmation by default', () => {
        expect(service.confirmation()).toBeNull();
    });

    it('should set the confirmation options via confirm()', () => {
        const accept = vi.fn().mockName('accept');
        service.confirm({ message: 'Are you sure?', header: 'Confirm', accept });
        expect(service.confirmation()).toEqual(expect.objectContaining({ message: 'Are you sure?', header: 'Confirm' }));
    });

    it('should store the exact options object without invoking callbacks', () => {
        const accept = vi.fn();
        const reject = vi.fn();
        const options: UiConfirmation = { message: 'x', accept, reject, key: 'k', target: null };
        service.confirm(options);
        expect(service.confirmation()).toBe(options);
        expect(accept).not.toHaveBeenCalled();
        expect(reject).not.toHaveBeenCalled();
    });

    it('should accept an empty options object', () => {
        service.confirm({});
        expect(service.confirmation()).toEqual({});
    });

    it('should replace a pending confirmation with the latest one', () => {
        service.confirm({ message: 'first', key: 'a' });
        service.confirm({ message: 'second', key: 'b' });
        expect(service.confirmation()?.message).toBe('second');
        expect(service.confirmation()?.key).toBe('b');
    });

    it('should clear the confirmation via close()', () => {
        service.confirm({ message: 'Are you sure?' });
        service.close();
        expect(service.confirmation()).toBeNull();
    });

    it('should be safe to close() when nothing is pending', () => {
        expect(() => service.close()).not.toThrow();
        service.close();
        expect(service.confirmation()).toBeNull();
    });

    it('should expose a read-only signal without a set method', () => {
        expect((service.confirmation as unknown as { set?: unknown }).set).toBeUndefined();
    });

    it('should be injectable as a root singleton', () => {
        TestBed.configureTestingModule({});
        const a = TestBed.inject(ConfirmationService);
        const b = TestBed.inject(ConfirmationService);
        expect(a).toBe(b);
        a.confirm({ message: 'shared' });
        expect(b.confirmation()?.message).toBe('shared');
    });
});
