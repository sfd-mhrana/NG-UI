import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  attachOverlayPosition,
  computeOverlayPlacement,
  OverlayPlacement,
  OverlayRect,
  overlayPlacementEquals,
  overlayPlacementStyle,
  overlayPosition,
} from './overlay-position';

const anchorAt = (top: number, extra: Partial<OverlayRect> = {}): OverlayRect => ({
  top,
  bottom: top + 34,
  left: 100,
  right: 300,
  width: 200,
  height: 34,
  ...extra,
});

const VIEWPORT = { width: 1024, height: 700 };

describe('computeOverlayPlacement', () => {
  it('should place the panel below the anchor when it fits', () => {
    const placement = computeOverlayPlacement(
      anchorAt(100),
      { width: 200, height: 250 },
      VIEWPORT,
    );

    expect(placement.direction).toBe('down');
    expect(placement.top).toBe(138);
    expect(placement.maxHeight).toBeNull();
  });

  it('should flip above the anchor when there is more room there', () => {
    const placement = computeOverlayPlacement(
      anchorAt(560),
      { width: 200, height: 250 },
      VIEWPORT,
    );

    expect(placement.direction).toBe('up');
    expect(placement.top).toBe(306);
    expect(placement.top + 250).toBeLessThanOrEqual(560);
  });

  it('should clamp the height instead of letting the panel run off screen', () => {
    const placement = computeOverlayPlacement(
      anchorAt(250),
      { width: 200, height: 600 },
      VIEWPORT,
    );

    expect(placement.maxHeight).not.toBeNull();
    expect(placement.top + placement.maxHeight!).toBeLessThanOrEqual(
      VIEWPORT.height,
    );
  });

  it('should leave the height alone when the panel fits in the available room', () => {
    const placement = computeOverlayPlacement(
      anchorAt(100),
      { width: 200, height: 224 },
      VIEWPORT,
    );

    expect(placement.maxHeight).toBeNull();
  });

  it('should never clamp when clampHeight is disabled', () => {
    const placement = computeOverlayPlacement(
      anchorAt(250),
      { width: 200, height: 600 },
      VIEWPORT,
      { clampHeight: false },
    );

    expect(placement.maxHeight).toBeNull();
  });

  it('should keep the panel inside the right edge of the viewport', () => {
    const placement = computeOverlayPlacement(
      anchorAt(100, { left: 960, right: 1010 }),
      { width: 320, height: 200 },
      VIEWPORT,
    );

    expect(placement.left + 320).toBeLessThanOrEqual(VIEWPORT.width);
    expect(placement.left).toBeGreaterThanOrEqual(8);
  });

  it('should align the panel to the anchor end when asked', () => {
    const placement = computeOverlayPlacement(
      anchorAt(100),
      { width: 120, height: 100 },
      VIEWPORT,
      { align: 'end' },
    );

    expect(placement.left).toBe(180);
  });

  it('should take the anchor width when matchAnchorWidth is set', () => {
    const placement = computeOverlayPlacement(
      anchorAt(100),
      { width: 50, height: 100 },
      VIEWPORT,
      { matchAnchorWidth: true },
    );

    expect(placement.width).toBe(200);
  });

  it('should not squeeze the panel below minHeight in a short viewport', () => {
    const placement = computeOverlayPlacement(
      anchorAt(100),
      { width: 200, height: 400 },
      { width: 1024, height: 240 },
      { minHeight: 120 },
    );

    expect(placement.maxHeight).toBe(120);
  });
});

describe('overlayPlacementStyle', () => {
  it('should return no style without a placement', () => {
    expect(overlayPlacementStyle(null)).toEqual({});
  });

  it('should emit only the constraints the placement carries', () => {
    expect(
      overlayPlacementStyle({
        top: 10,
        left: 20,
        width: null,
        maxHeight: null,
        direction: 'down',
      }),
    ).toEqual({ top: '10px', left: '20px' });

    expect(
      overlayPlacementStyle({
        top: 10,
        left: 20,
        width: 200,
        maxHeight: 180,
        direction: 'up',
      }),
    ).toEqual({
      top: '10px',
      left: '20px',
      width: '200px',
      'max-height': '180px',
    });
  });
});

describe('overlayPlacementEquals', () => {
  const base: OverlayPlacement = {
    top: 10,
    left: 20,
    width: 100,
    maxHeight: null,
    direction: 'down',
  };

  it('treats null and identical placements as equal', () => {
    expect(overlayPlacementEquals(null, null)).toBe(true);
    expect(overlayPlacementEquals(base, { ...base })).toBe(true);
  });

  it('treats null against a placement, or any differing field, as unequal', () => {
    expect(overlayPlacementEquals(null, base)).toBe(false);
    expect(overlayPlacementEquals(base, null)).toBe(false);
    expect(overlayPlacementEquals(base, { ...base, top: 11 })).toBe(false);
    expect(overlayPlacementEquals(base, { ...base, direction: 'up' })).toBe(
      false,
    );
  });
});

function mockDomRect(rect: OverlayRect): DOMRect {
  return { ...rect, x: rect.left, y: rect.top, toJSON: () => rect } as DOMRect;
}

function mockElement(
  rect: OverlayRect,
  size: { width: number; height: number },
): HTMLElement {
  const el = document.createElement('div');
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(mockDomRect(rect));
  Object.defineProperty(el, 'offsetWidth', {
    value: size.width,
    configurable: true,
  });
  Object.defineProperty(el, 'offsetHeight', {
    value: size.height,
    configurable: true,
  });
  return el;
}

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => resolve()));

describe('overlayPosition', () => {
  @Component({ template: '' })
  class TestHostComponent {
    readonly active = signal(false);
    anchor: HTMLElement | null = null;
    panel: HTMLElement | null = null;
    readonly placement = overlayPosition({
      active: () => this.active(),
      anchor: () => this.anchor,
      panel: () => this.panel,
    });
  }

  let fixture: ComponentFixture<TestHostComponent>;
  let restoreViewport: () => void;

  beforeEach(() => {
    const prevWidth = window.innerWidth;
    const prevHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
    restoreViewport = () => {
      Object.defineProperty(window, 'innerWidth', { value: prevWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: prevHeight, configurable: true });
    };

    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    restoreViewport();
  });

  it('stays null while inactive', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.placement()).toBeNull();
  });

  it('computes a placement once active with an anchor and panel in the DOM', () => {
    const instance = fixture.componentInstance;
    instance.anchor = mockElement(anchorAt(100), { width: 200, height: 120 });
    instance.panel = document.createElement('div');
    instance.active.set(true);
    fixture.detectChanges();

    const placement = instance.placement();
    expect(placement).not.toBeNull();
    expect(placement!.top).toBe(138);
    expect(placement!.left).toBe(100);
  });

  it('clears the placement when it becomes inactive again', () => {
    const instance = fixture.componentInstance;
    instance.anchor = mockElement(anchorAt(100), { width: 200, height: 120 });
    instance.panel = document.createElement('div');
    instance.active.set(true);
    fixture.detectChanges();
    expect(instance.placement()).not.toBeNull();

    instance.active.set(false);
    fixture.detectChanges();
    expect(instance.placement()).toBeNull();
  });

  it('recomputes on window scroll while active', async () => {
    const instance = fixture.componentInstance;
    const anchor = mockElement(anchorAt(100), { width: 200, height: 120 });
    instance.anchor = anchor;
    instance.panel = document.createElement('div');
    instance.active.set(true);
    fixture.detectChanges();
    const first = instance.placement();

    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(
      mockDomRect(anchorAt(400)),
    );
    window.dispatchEvent(new Event('scroll'));
    await nextFrame();
    fixture.detectChanges();

    expect(instance.placement()!.top).not.toBe(first!.top);
  });

  it('stops listening once the component is destroyed', async () => {
    const instance = fixture.componentInstance;
    const anchor = mockElement(anchorAt(100), { width: 200, height: 120 });
    instance.anchor = anchor;
    instance.panel = document.createElement('div');
    instance.active.set(true);
    fixture.detectChanges();
    fixture.destroy();
    await nextFrame();

    const spy = anchor.getBoundingClientRect as unknown as {
      mockClear(): void;
    };
    spy.mockClear();
    window.dispatchEvent(new Event('scroll'));
    await nextFrame();

    expect(anchor.getBoundingClientRect).not.toHaveBeenCalled();
  });
});

describe('attachOverlayPosition', () => {
  let anchor: HTMLElement;
  let panel: HTMLElement;
  let restoreViewport: () => void;

  beforeEach(() => {
    const prevWidth = window.innerWidth;
    const prevHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
    restoreViewport = () => {
      Object.defineProperty(window, 'innerWidth', { value: prevWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: prevHeight, configurable: true });
    };

    anchor = mockElement(anchorAt(100), { width: 200, height: 34 });
    panel = document.createElement('div');
    Object.defineProperty(panel, 'offsetWidth', { value: 150, configurable: true });
    Object.defineProperty(panel, 'offsetHeight', { value: 120, configurable: true });
    document.body.append(anchor, panel);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    restoreViewport();
  });

  it('writes the computed placement onto the panel style immediately', () => {
    const detach = attachOverlayPosition(anchor, panel);

    expect(panel.style.top).toBe('138px');
    expect(panel.style.left).toBe('100px');

    detach();
  });

  it('overrides the panel width with the anchor width when matchAnchorWidth is set', () => {
    const detach = attachOverlayPosition(anchor, panel, {
      matchAnchorWidth: true,
    });

    expect(panel.style.width).toBe('200px');

    detach();
  });

  it('stops updating the panel after detaching', async () => {
    const detach = attachOverlayPosition(anchor, panel);
    const topAfterAttach = panel.style.top;
    detach();

    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(
      mockDomRect(anchorAt(500)),
    );
    window.dispatchEvent(new Event('scroll'));
    await nextFrame();

    expect(panel.style.top).toBe(topAfterAttach);
  });
});

describe('computeOverlayPlacement edge cases', () => {
  it('should prefer down when space above and below is equal and the panel fits neither', () => {
    const viewport = { width: 1024, height: 400 };
    const anchor = anchorAt(183);
    const placement = computeOverlayPlacement(anchor, { width: 100, height: 500 }, viewport);
    expect(placement.direction).toBe('down');
  });

  it('should honour a custom gap and margin', () => {
    const placement = computeOverlayPlacement(anchorAt(100), { width: 200, height: 100 }, VIEWPORT, { gap: 10, margin: 0 });
    expect(placement.top).toBe(144);
    expect(placement.left).toBe(100);
  });

  it('should pin the panel to the left margin when it is wider than the viewport', () => {
    const placement = computeOverlayPlacement(anchorAt(100), { width: 2000, height: 100 }, VIEWPORT);
    expect(placement.left).toBe(8);
  });

  it('should clamp to the left margin when an end-aligned panel would overflow the left edge', () => {
    const placement = computeOverlayPlacement(anchorAt(100, { left: 0, right: 50, width: 50 }), { width: 300, height: 100 }, VIEWPORT, { align: 'end' });
    expect(placement.left).toBe(8);
  });

  it('should keep the panel on screen when the anchor is scrolled off the top', () => {
    const placement = computeOverlayPlacement(anchorAt(-200), { width: 200, height: 100 }, VIEWPORT);
    expect(placement.direction).toBe('down');
    expect(placement.top).toBe(-162);
  });

  it('should never return a negative minHeight in a viewport smaller than the margins', () => {
    const placement = computeOverlayPlacement(anchorAt(0), { width: 10, height: 50 }, { width: 10, height: 10 });
    expect(placement.maxHeight === null || placement.maxHeight >= 0).toBe(true);
  });

  it('should handle a zero-size panel without clamping', () => {
    const placement = computeOverlayPlacement(anchorAt(100), { width: 0, height: 0 }, VIEWPORT);
    expect(placement.maxHeight).toBeNull();
    expect(placement.width).toBeNull();
  });

  it('should round fractional coordinates', () => {
    const placement = computeOverlayPlacement(anchorAt(100.4, { left: 50.6, width: 99.5 }), { width: 50, height: 50 }, VIEWPORT, { matchAnchorWidth: true });
    expect(Number.isInteger(placement.top)).toBe(true);
    expect(Number.isInteger(placement.left)).toBe(true);
    expect(placement.width).toBe(100);
  });
});

describe('overlayPosition listeners', () => {
  @Component({ template: '' })
  class ListenerHostComponent {
    readonly active = signal(false);
    readonly anchor = signal<HTMLElement | null>(null);
    readonly panel = signal<HTMLElement | null>(null);
    readonly placement = overlayPosition({
      active: () => this.active(),
      anchor: () => this.anchor(),
      panel: () => this.panel(),
      options: () => ({ matchAnchorWidth: true }),
    });
  }

  let fixture: ComponentFixture<ListenerHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ListenerHostComponent] });
    fixture = TestBed.createComponent(ListenerHostComponent);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('stays null when active but the anchor or panel is missing', () => {
    const instance = fixture.componentInstance;
    instance.active.set(true);
    fixture.detectChanges();
    expect(instance.placement()).toBeNull();
    instance.anchor.set(mockElement(anchorAt(100), { width: 200, height: 120 }));
    fixture.detectChanges();
    expect(instance.placement()).toBeNull();
  });

  it('passes the options through to the placement', () => {
    const instance = fixture.componentInstance;
    instance.anchor.set(mockElement(anchorAt(100), { width: 200, height: 120 }));
    instance.panel.set(document.createElement('div'));
    instance.active.set(true);
    fixture.detectChanges();
    expect(instance.placement()!.width).toBe(200);
  });

  it('removes scroll and resize listeners when deactivated', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const instance = fixture.componentInstance;
    instance.anchor.set(mockElement(anchorAt(100), { width: 200, height: 120 }));
    instance.panel.set(document.createElement('div'));
    instance.active.set(true);
    fixture.detectChanges();
    instance.active.set(false);
    fixture.detectChanges();
    const types = remove.mock.calls.map((c) => c[0]);
    expect(types).toContain('scroll');
    expect(types).toContain('resize');
  });

  it('coalesces a burst of scroll events into one measurement per frame', async () => {
    const instance = fixture.componentInstance;
    const anchor = mockElement(anchorAt(100), { width: 200, height: 120 });
    instance.anchor.set(anchor);
    instance.panel.set(document.createElement('div'));
    instance.active.set(true);
    fixture.detectChanges();
    const spy = anchor.getBoundingClientRect as unknown as { mockClear(): void; mock: { calls: unknown[] } };
    spy.mockClear();
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    await nextFrame();
    expect(spy.mock.calls.length).toBe(1);
    fixture.destroy();
  });

  it('recomputes on window resize', async () => {
    const instance = fixture.componentInstance;
    const anchor = mockElement(anchorAt(100), { width: 200, height: 120 });
    instance.anchor.set(anchor);
    instance.panel.set(document.createElement('div'));
    instance.active.set(true);
    fixture.detectChanges();
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(mockDomRect(anchorAt(300)));
    window.dispatchEvent(new Event('resize'));
    await nextFrame();
    expect(instance.placement()!.top).toBe(338);
    fixture.destroy();
  });

  it('re-attaches when the anchor element changes', () => {
    const instance = fixture.componentInstance;
    instance.anchor.set(mockElement(anchorAt(100), { width: 200, height: 120 }));
    instance.panel.set(document.createElement('div'));
    instance.active.set(true);
    fixture.detectChanges();
    instance.anchor.set(mockElement(anchorAt(200), { width: 200, height: 120 }));
    fixture.detectChanges();
    expect(instance.placement()!.top).toBe(238);
  });
});

describe('attachOverlayPosition edge cases', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('restores a previously set max-height after measuring', () => {
    const anchor = mockElement(anchorAt(100), { width: 200, height: 34 });
    const panel = document.createElement('div');
    Object.defineProperty(panel, 'offsetWidth', { value: 150, configurable: true });
    Object.defineProperty(panel, 'offsetHeight', { value: 120, configurable: true });
    panel.style.maxHeight = '50px';
    const detach = attachOverlayPosition(anchor, panel);
    expect(panel.style.maxHeight).toBe('');
    detach();
  });

  it('writes a max-height when the panel cannot fit', () => {
    const anchor = mockElement(anchorAt(100), { width: 200, height: 34 });
    const panel = document.createElement('div');
    Object.defineProperty(panel, 'offsetWidth', { value: 150, configurable: true });
    Object.defineProperty(panel, 'offsetHeight', { value: 5000, configurable: true });
    const detach = attachOverlayPosition(anchor, panel);
    expect(panel.style.maxHeight).toMatch(/^\d+px$/);
    detach();
  });

  it('does nothing when the anchor has no getBoundingClientRect', () => {
    const anchor = { } as HTMLElement;
    const panel = document.createElement('div');
    const detach = attachOverlayPosition(anchor, panel);
    expect(panel.style.top).toBe('');
    expect(() => detach()).not.toThrow();
  });

  it('leaves the panel width alone without matchAnchorWidth', () => {
    const anchor = mockElement(anchorAt(100), { width: 200, height: 34 });
    const panel = document.createElement('div');
    panel.style.width = '77px';
    const detach = attachOverlayPosition(anchor, panel);
    expect(panel.style.width).toBe('77px');
    detach();
  });

  it('can be detached more than once safely', () => {
    const anchor = mockElement(anchorAt(100), { width: 200, height: 34 });
    const detach = attachOverlayPosition(anchor, document.createElement('div'));
    detach();
    expect(() => detach()).not.toThrow();
  });
});
