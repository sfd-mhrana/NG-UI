import { TestBed } from '@angular/core/testing';
import { MessageService } from './message.service';

describe('MessageService', () => {
    let service: MessageService;

    beforeEach(() => {
        service = new MessageService();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should have no messages by default', () => {
        expect(service.messages()).toEqual([]);
    });

    it('should add a message with defaults applied', () => {
        service.add({ summary: 'Saved' });
        const [msg] = service.messages();
        expect(msg.summary).toBe('Saved');
        expect(msg.severity).toBe('info');
        expect(msg.life).toBe(3000);
        expect(msg.sticky).toBe(false);
        expect(msg.id).toBeTruthy();
        expect(msg.closing).toBeUndefined();
        expect(msg.detail).toBeUndefined();
        expect(msg.key).toBeUndefined();
    });

    it('should keep explicitly provided fields', () => {
        service.add({ severity: 'error', summary: 'S', detail: 'D', life: 10, sticky: true, key: 'toast-a' });
        expect(service.messages()[0]).toEqual(expect.objectContaining({
            severity: 'error', summary: 'S', detail: 'D', life: 10, sticky: true, key: 'toast-a',
        }));
    });

    it.each(['success', 'info', 'warn', 'error', 'secondary', 'contrast'] as const)('should accept the %s severity', (severity) => {
        service.add({ severity, sticky: true });
        expect(service.messages()[0].severity).toBe(severity);
    });

    it('should accept an entirely empty message', () => {
        service.add({});
        expect(service.messages().length).toBe(1);
        expect(service.messages()[0].summary).toBeUndefined();
    });

    it('should give every message a unique id and preserve insertion order', () => {
        service.add({ summary: 'A', sticky: true });
        service.add({ summary: 'B', sticky: true });
        service.add({ summary: 'A', sticky: true });
        const msgs = service.messages();
        expect(msgs.map(m => m.summary)).toEqual(['A', 'B', 'A']);
        expect(new Set(msgs.map(m => m.id)).size).toBe(3);
    });

    it('should not mutate the previous array reference when adding', () => {
        service.add({ summary: 'A', sticky: true });
        const before = service.messages();
        service.add({ summary: 'B', sticky: true });
        expect(before.length).toBe(1);
        expect(service.messages()).not.toBe(before);
    });

    it('should auto-remove a non-sticky message after its life expires', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Bye', life: 100 });
        expect(service.messages().length).toBe(1);
        vi.advanceTimersByTime(99);
        expect(service.messages()[0].closing).toBeUndefined();
        vi.advanceTimersByTime(1);
        expect(service.messages()[0].closing).toBe(true);
        vi.advanceTimersByTime(199);
        expect(service.messages().length).toBe(1);
        vi.advanceTimersByTime(1);
        expect(service.messages().length).toBe(0);
    });

    it('should use the 3000ms default life when none is given', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Default' });
        vi.advanceTimersByTime(2999);
        expect(service.messages()[0].closing).toBeUndefined();
        vi.advanceTimersByTime(1);
        expect(service.messages()[0].closing).toBe(true);
    });

    it('should treat a life of 0 as an immediate expiry, not as the default', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Zero', life: 0 });
        expect(service.messages()[0].life).toBe(0);
        vi.advanceTimersByTime(0);
        expect(service.messages()[0].closing).toBe(true);
        vi.advanceTimersByTime(200);
        expect(service.messages()).toEqual([]);
    });

    it('should not auto-remove a sticky message', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Sticky', sticky: true, life: 50 });
        vi.advanceTimersByTime(500);
        expect(service.messages().length).toBe(1);
        expect(service.messages()[0].closing).toBeUndefined();
    });

    it('should only remove the targeted message and leave others untouched', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Keep', sticky: true });
        service.add({ summary: 'Drop', sticky: true });
        const [keep, drop] = service.messages();
        service.remove(drop.id);
        expect(service.messages()[0]).toBe(keep);
        vi.advanceTimersByTime(200);
        expect(service.messages()).toEqual([keep]);
    });

    it('should mark a message closing then remove it via remove()', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Removable', sticky: true });
        const id = service.messages()[0].id;
        service.remove(id);
        expect(service.messages()[0].closing).toBe(true);
        vi.advanceTimersByTime(200);
        expect(service.messages().length).toBe(0);
    });

    it('should ignore a second remove() call on an already-closing message', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Removable', sticky: true });
        const id = service.messages()[0].id;
        service.remove(id);
        service.remove(id);
        expect(vi.getTimerCount()).toBe(1);
        vi.advanceTimersByTime(200);
        expect(service.messages().length).toBe(0);
    });

    it('should ignore remove() for an unknown id', () => {
        vi.useFakeTimers();
        service.add({ summary: 'A', sticky: true });
        const before = service.messages();
        service.remove('nope');
        expect(service.messages()).toBe(before);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('should not throw when the auto-expiry fires after the message was manually removed', () => {
        vi.useFakeTimers();
        service.add({ summary: 'A', life: 1000 });
        service.remove(service.messages()[0].id);
        vi.advanceTimersByTime(200);
        expect(service.messages()).toEqual([]);
        expect(() => vi.advanceTimersByTime(1000)).not.toThrow();
        expect(service.messages()).toEqual([]);
    });

    it('should not resurrect messages when the auto-expiry fires after clear()', () => {
        vi.useFakeTimers();
        service.add({ summary: 'A', life: 100 });
        service.clear();
        vi.advanceTimersByTime(500);
        expect(service.messages()).toEqual([]);
    });

    it('should not drop a newly added message when a pending removal of a cleared message fires', () => {
        vi.useFakeTimers();
        service.add({ summary: 'Old', sticky: true });
        service.remove(service.messages()[0].id);
        service.clear();
        service.add({ summary: 'New', sticky: true });
        vi.advanceTimersByTime(200);
        expect(service.messages().map(m => m.summary)).toEqual(['New']);
    });

    it('should clear all messages via clear()', () => {
        service.add({ summary: 'One', sticky: true });
        service.add({ summary: 'Two', sticky: true });
        service.clear();
        expect(service.messages()).toEqual([]);
    });

    it('should be safe to clear() an empty list', () => {
        expect(() => service.clear()).not.toThrow();
        expect(service.messages()).toEqual([]);
    });

    it('should store summary/detail verbatim without HTML processing', () => {
        service.add({ summary: '<img src=x onerror=alert(1)>', detail: '<b>x</b>', sticky: true });
        expect(service.messages()[0].summary).toBe('<img src=x onerror=alert(1)>');
        expect(service.messages()[0].detail).toBe('<b>x</b>');
    });

    it('should be injectable as a root singleton', () => {
        TestBed.configureTestingModule({});
        const a = TestBed.inject(MessageService);
        expect(TestBed.inject(MessageService)).toBe(a);
    });
});
