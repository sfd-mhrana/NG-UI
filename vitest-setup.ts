// Shared Vitest test-environment polyfills for browser APIs jsdom doesn't implement.
// Referenced via vitest-base.config.ts `test.setupFiles`.

if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

if (typeof navigator !== 'undefined' && !navigator.clipboard) {
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: () => Promise.resolve(),
      readText: () => Promise.resolve(''),
    },
    configurable: true,
  });
}

if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function (): void {
    /* jsdom has no layout engine; no-op */
  };
}

if (typeof window !== 'undefined' && typeof window.IntersectionObserver === 'undefined') {
  class IntersectionObserverPolyfill {
    readonly root = null;
    readonly rootMargin = '';
    readonly thresholds: ReadonlyArray<number> = [];
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }
  // @ts-expect-error jsdom does not ship an IntersectionObserver implementation
  window.IntersectionObserver = IntersectionObserverPolyfill;
  // @ts-expect-error also expose as a bare global for code that references it unqualified
  globalThis.IntersectionObserver = IntersectionObserverPolyfill;
}

if (typeof window !== 'undefined' && typeof window.ResizeObserver === 'undefined') {
  class ResizeObserverPolyfill {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  // @ts-expect-error jsdom does not ship a ResizeObserver implementation
  window.ResizeObserver = ResizeObserverPolyfill;
  // @ts-expect-error also expose as a bare global for code that references it unqualified
  globalThis.ResizeObserver = ResizeObserverPolyfill;
}

if (typeof window !== 'undefined' && typeof window.ClipboardEvent === 'undefined') {
  class ClipboardEventPolyfill extends Event {
    readonly clipboardData: DataTransfer | null;
    constructor(type: string, eventInitDict: EventInit & { clipboardData?: DataTransfer | null } = {}) {
      super(type, eventInitDict);
      this.clipboardData = eventInitDict.clipboardData ?? null;
    }
  }
  // @ts-expect-error jsdom does not ship a ClipboardEvent implementation
  window.ClipboardEvent = ClipboardEventPolyfill;
  // @ts-expect-error also expose as a bare global for code that references it unqualified
  globalThis.ClipboardEvent = ClipboardEventPolyfill;
}
