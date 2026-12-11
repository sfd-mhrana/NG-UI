import { effect, Signal, signal } from '@angular/core';

export type OverlayAlign = 'start' | 'end';
export type OverlayDirection = 'down' | 'up';

export interface OverlayRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface OverlaySize {
  width: number;
  height: number;
}

export interface OverlayPositionOptions {
  /** Distance between the anchor and the panel. */
  gap?: number;
  /** Minimum distance kept between the panel and every viewport edge. */
  margin?: number;
  /** `start` aligns the left edges to the anchor, `end` the right edges. */
  align?: OverlayAlign;
  /** Force the panel to the anchor's width (trigger-style dropdowns). */
  matchAnchorWidth?: boolean;
  /** Never clamp the panel below this, even when the viewport is tiny. */
  minHeight?: number;
  /**
   * Set to false for overlays whose children escape their box (flyout submenus
   * need `overflow: visible`, so a `max-height` would cut them off instead).
   */
  clampHeight?: boolean;
}

export interface OverlayPlacement {
  top: number;
  left: number;
  /** `null` when the panel keeps its own width. */
  width: number | null;
  /** `null` when `clampHeight` is disabled. */
  maxHeight: number | null;
  direction: OverlayDirection;
}

const DEFAULT_GAP = 4;
const DEFAULT_MARGIN = 8;
const DEFAULT_MIN_HEIGHT = 120;

/**
 * Places a panel against an anchor inside the viewport: flips above the anchor
 * when there is more room there, clamps horizontally, and hands back a
 * `maxHeight` when the panel would otherwise be cut off by a viewport edge, so
 * it scrolls internally instead.
 */
export function computeOverlayPlacement(
  anchor: OverlayRect,
  panel: OverlaySize,
  viewport: OverlaySize,
  options: OverlayPositionOptions = {},
): OverlayPlacement {
  const gap = options.gap ?? DEFAULT_GAP;
  const margin = options.margin ?? DEFAULT_MARGIN;
  const align = options.align ?? 'start';
  const minHeight = Math.min(
    options.minHeight ?? DEFAULT_MIN_HEIGHT,
    Math.max(0, viewport.height - margin * 2),
  );

  const spaceBelow = viewport.height - anchor.bottom - gap - margin;
  const spaceAbove = anchor.top - gap - margin;
  const direction: OverlayDirection =
    panel.height <= spaceBelow || spaceBelow >= spaceAbove ? 'down' : 'up';

  const room = direction === 'down' ? spaceBelow : spaceAbove;
  const maxHeight = Math.max(minHeight, Math.round(room));
  const height = Math.min(panel.height, maxHeight);
  // Only take over the height when the panel genuinely doesn't fit; otherwise
  // leave it to the panel's own CSS (a design cap like `max-h-56`).
  const clamped =
    options.clampHeight !== false && panel.height > maxHeight ? maxHeight : null;

  const top =
    direction === 'down'
      ? Math.min(
          anchor.bottom + gap,
          Math.max(margin, viewport.height - margin - height),
        )
      : Math.max(margin, anchor.top - gap - height);

  const width = options.matchAnchorWidth ? anchor.width : panel.width;
  const rawLeft = align === 'end' ? anchor.right - width : anchor.left;
  const left =
    width + margin * 2 > viewport.width
      ? margin
      : Math.max(margin, Math.min(rawLeft, viewport.width - width - margin));

  return {
    top: Math.round(top),
    left: Math.round(left),
    width: options.matchAnchorWidth ? Math.round(anchor.width) : null,
    maxHeight: clamped,
    direction,
  };
}

export function overlayPlacementStyle(
  placement: OverlayPlacement | null,
): Record<string, string> {
  if (!placement) return {};
  const style: Record<string, string> = {
    top: `${placement.top}px`,
    left: `${placement.left}px`,
  };
  if (placement.maxHeight !== null)
    style['max-height'] = `${placement.maxHeight}px`;
  if (placement.width !== null) style['width'] = `${placement.width}px`;
  return style;
}

export function overlayPlacementEquals(
  a: OverlayPlacement | null,
  b: OverlayPlacement | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.maxHeight === b.maxHeight &&
    a.direction === b.direction
  );
}

/**
 * How tall the panel wants to be, with our own `max-height` lifted for the
 * measurement — otherwise a panel we clamped once would report the clamped
 * height forever and could never claim more room after a scroll.
 */
function measureNaturalSize(panel: HTMLElement): OverlaySize {
  const previous = panel.style.maxHeight;
  // Cleared, not `none`: the panel's own CSS cap must still apply, so a panel
  // that fits inside its design cap never asks for more room than that.
  panel.style.maxHeight = '';
  // offsetWidth/Height, not getBoundingClientRect: several panels animate in
  // with a `scale()` transform, which would otherwise make us measure — and
  // place — a panel mid-animation at the wrong size.
  const size = { width: panel.offsetWidth, height: panel.offsetHeight };
  panel.style.maxHeight = previous;
  return size;
}

/**
 * Keeps a fixed-position panel glued to its anchor while it is open.
 *
 * Repositions on window scroll (capture: inner scroll containers don't bubble),
 * on resize, and — the case every hand-rolled copy of this math used to miss —
 * when the panel's own content resizes, e.g. a lazily loaded option list
 * arriving after the panel opened and pushing it past the bottom of the screen.
 * Work is coalesced into an animation frame so a scroll burst costs one layout.
 */
function createOverlayPositioner(
  anchor: HTMLElement,
  panel: HTMLElement,
  options: OverlayPositionOptions,
  emit: (placement: OverlayPlacement) => void,
): () => void {
  let frame: number | null = null;
  let measuring = false;

  const update = (): void => {
    frame = null;
    if (typeof anchor.getBoundingClientRect !== 'function') return;
    measuring = true;
    const size = measureNaturalSize(panel);
    measuring = false;
    emit(
      computeOverlayPlacement(
        anchor.getBoundingClientRect(),
        size,
        { width: window.innerWidth, height: window.innerHeight },
        options,
      ),
    );
  };

  const schedule = (): void => {
    if (frame !== null) return;
    frame = requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', schedule, true);
  window.addEventListener('resize', schedule);
  const observer =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (!measuring) schedule();
        });
  observer?.observe(panel);

  return () => {
    if (frame !== null) cancelAnimationFrame(frame);
    window.removeEventListener('scroll', schedule, true);
    window.removeEventListener('resize', schedule);
    observer?.disconnect();
  };
}

export interface OverlayPositionConfig {
  /** Positions (and listens) only while this is true. */
  active: () => boolean;
  anchor: () => HTMLElement | null | undefined;
  panel: () => HTMLElement | null | undefined;
  options?: () => OverlayPositionOptions;
}

/**
 * Signal-based placement for components that render their panel from a
 * template. Bind the result through `overlayPlacementStyle()`. Must be called
 * in an injection context.
 */
export function overlayPosition(
  config: OverlayPositionConfig,
): Signal<OverlayPlacement | null> {
  const placement = signal<OverlayPlacement | null>(null, {
    equal: overlayPlacementEquals,
  });

  effect((onCleanup) => {
    const anchorEl = config.anchor();
    const panelEl = config.panel();
    const options = config.options?.() ?? {};
    if (
      !config.active() ||
      !anchorEl ||
      !panelEl ||
      typeof window === 'undefined'
    ) {
      placement.set(null);
      return;
    }
    onCleanup(
      createOverlayPositioner(anchorEl, panelEl, options, (next) =>
        placement.set(next),
      ),
    );
  });

  return placement.asReadonly();
}

/**
 * Imperative twin of `overlayPosition()` for overlays that portal a plain DOM
 * node instead of rendering a template. Returns a dispose function.
 */
export function attachOverlayPosition(
  anchor: HTMLElement,
  panel: HTMLElement,
  options: OverlayPositionOptions = {},
): () => void {
  if (typeof window === 'undefined') return () => undefined;
  let current: OverlayPlacement | null = null;
  return createOverlayPositioner(anchor, panel, options, (placement) => {
    if (overlayPlacementEquals(current, placement)) return;
    current = placement;
    panel.style.top = `${placement.top}px`;
    panel.style.left = `${placement.left}px`;
    panel.style.maxHeight =
      placement.maxHeight === null ? '' : `${placement.maxHeight}px`;
    if (placement.width !== null) panel.style.width = `${placement.width}px`;
  });
}
