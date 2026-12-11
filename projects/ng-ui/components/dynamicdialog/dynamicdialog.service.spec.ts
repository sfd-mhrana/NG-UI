import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { DynamicDialogService } from './dynamicdialog.service';

@Component({ template: '' })
class DummyContentComponent {}

describe('DynamicDialogService', () => {
  let service: DynamicDialogService;
  let overlayStack: OverlayStackService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DynamicDialogService);
    overlayStack = TestBed.inject(OverlayStackService);
    document.body.style.overflow = '';
  });

  it('should start with no open dialogs', () => {
    expect(service.states()).toEqual([]);
  });

  it('should push a new state onto the stack when opened', () => {
    service.open(DummyContentComponent, { header: 'Title' });
    expect(service.states().length).toBe(1);
    expect(service.states()[0].component).toBe(DummyContentComponent);
    expect(service.states()[0].config.header).toBe('Title');
  });

  it('should assign increasing unique ids across opens', () => {
    const ref1 = service.open(DummyContentComponent);
    const ref2 = service.open(DummyContentComponent);
    expect(ref1).not.toBe(ref2);
    const ids = service.states().map((s) => s.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('should remove the state and emit onClose when the ref is closed', () => {
    const ref = service.open(DummyContentComponent);
    const results: unknown[] = [];
    ref.onClose.subscribe((r) => results.push(r));

    ref.close('done');

    expect(service.states()).toEqual([]);
    expect(results).toEqual(['done']);
  });

  it('should close only the top-most dialog with closeTop()', () => {
    const ref1 = service.open(DummyContentComponent);
    service.open(DummyContentComponent);
    const closed: unknown[] = [];
    ref1.onClose.subscribe((r) => closed.push(r));

    service.closeTop();

    expect(service.states().length).toBe(1);
    expect(closed).toEqual([]);
  });

  it('should do nothing when closeTop() is called with no open dialogs', () => {
    expect(() => service.closeTop()).not.toThrow();
  });

  it('should assign each dialog an increasing zIndex from OverlayStackService.open()', () => {
    const openSpy = vi.spyOn(overlayStack, 'open');
    service.open(DummyContentComponent);
    service.open(DummyContentComponent);

    expect(openSpy).toHaveBeenCalledTimes(2);
    const [first, second] = service.states().map((s) => s.zIndex);
    expect(second).toBeGreaterThan(first);
  });

  it('should lock scroll for a modal dialog (default) and unlock it when closed', () => {
    const ref = service.open(DummyContentComponent);
    expect(document.body.style.overflow).toBe('hidden');

    ref.close();
    expect(document.body.style.overflow).toBe('');
  });

  it('should not lock scroll for a non-modal dialog (config.modal === false)', () => {
    service.open(DummyContentComponent, { modal: false });
    expect(document.body.style.overflow).toBe('');
  });

  it('should keep scroll locked while N modal dialogs are open, only unlocking after the last one closes', () => {
    const ref1 = service.open(DummyContentComponent);
    const ref2 = service.open(DummyContentComponent);
    const ref3 = service.open(DummyContentComponent);
    expect(document.body.style.overflow).toBe('hidden');

    ref1.close();
    expect(document.body.style.overflow).toBe('hidden');

    ref2.close();
    expect(document.body.style.overflow).toBe('hidden');

    ref3.close();
    expect(document.body.style.overflow).toBe('');
  });

  it('should not decrement the shared lock count more than once if ref.close() is called multiple times (idempotent close)', () => {
    // Regression test: DynamicDialogRef.close() must be idempotent. Without a
    // guard, a double-invocation (e.g. a fast double-click before the panel
    // is removed from the DOM) would call unlockScroll() twice for a single
    // lockScroll(), prematurely unlocking scroll while another modal dialog
    // is still open.
    const refA = service.open(DummyContentComponent);
    service.open(DummyContentComponent); // second modal dialog stays open
    expect(document.body.style.overflow).toBe('hidden');

    refA.close();
    refA.close();
    refA.close();

    expect(document.body.style.overflow).toBe('hidden');
  });

  it('should only emit onClose once even if ref.close() is called multiple times', () => {
    const ref = service.open(DummyContentComponent);
    const results: unknown[] = [];
    ref.onClose.subscribe((r) => results.push(r));

    ref.close('first');
    ref.close('second');

    expect(results).toEqual(['first']);
  });
});
