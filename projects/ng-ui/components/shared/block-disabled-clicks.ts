import { DestroyRef, ElementRef, inject } from '@angular/core';

const BLOCKED_EVENTS = ['click', 'auxclick'] as const;

// Host-level listeners (routerLink, (click), row handlers) fire even when the inner control is
// disabled, so swallow the click in the capture phase before any of them run. `auxclick` covers
// middle-click, which would otherwise open a disabled link's href in a new tab.
export function blockClicksWhileDisabled(isDisabled: () => boolean): void {
  const host: HTMLElement = inject(ElementRef).nativeElement;
  const listener = (e: Event) => {
    if (!isDisabled()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  for (const type of BLOCKED_EVENTS) host.addEventListener(type, listener, true);
  inject(DestroyRef).onDestroy(() => {
    for (const type of BLOCKED_EVENTS) host.removeEventListener(type, listener, true);
  });
}
