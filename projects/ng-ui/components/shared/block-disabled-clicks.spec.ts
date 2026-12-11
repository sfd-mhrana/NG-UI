import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { ButtonComponent } from '../button/button.component';
import { FButtonDirective } from '../button/f-button.directive';

@Component({
  imports: [ButtonComponent, FButtonDirective, RouterLink],
  template: `
    <f-button id="host" icon="x" [disabled]="disabled()" routerLink="/target" (click)="clicks = clicks + 1"></f-button>
    <a id="anchor" fButton label="Go" [disabled]="disabled()" routerLink="/target"></a>
    <a id="tabbed" fButton label="Tabbed" tabindex="2" [disabled]="disabled()" routerLink="/target"></a>
    <button id="native" fButton label="Native" [disabled]="disabled()"></button>
  `,
})
class TestHostComponent {
  readonly disabled = signal(true);
  clicks = 0;
}

describe('blockClicksWhileDisabled', () => {
  let host: TestHostComponent;
  let el: HTMLElement;
  let router: Router;
  let fixture: ReturnType<typeof TestBed.createComponent<TestHostComponent>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [provideRouter([{ path: 'target', children: [] }])],
    });
    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    router = TestBed.inject(Router);
  });

  it('should stop routerLink and (click) on a disabled f-button host', async () => {
    el.querySelector<HTMLElement>('#host')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/');
    expect(host.clicks).toBe(0);
  });

  it('should stop routerLink on a disabled fButton anchor', async () => {
    el.querySelector<HTMLElement>('#anchor')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/');
  });

  it('should let clicks through once enabled', async () => {
    host.disabled.set(false);
    fixture.detectChanges();
    el.querySelector<HTMLElement>('#host')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/target');
    expect(host.clicks).toBe(1);
  });

  it('should prevent middle-click on a disabled fButton anchor', () => {
    const event = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    el.querySelector<HTMLElement>('#anchor')!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('should take a disabled fButton anchor out of the tab order and restore it when enabled', () => {
    const anchor = el.querySelector<HTMLElement>('#anchor')!;
    const tabbed = el.querySelector<HTMLElement>('#tabbed')!;
    expect(anchor.getAttribute('tabindex')).toBe('-1');
    expect(tabbed.getAttribute('tabindex')).toBe('-1');

    host.disabled.set(false);
    fixture.detectChanges();

    expect(anchor.hasAttribute('tabindex')).toBe(false);
    expect(tabbed.getAttribute('tabindex')).toBe('2');
  });

  it('should leave tabindex alone on a native fButton button', () => {
    expect(el.querySelector<HTMLElement>('#native')!.hasAttribute('tabindex')).toBe(false);
  });

  it('should stop propagation to bubbling listeners on ancestors while disabled', () => {
    const spy = vi.fn();
    el.addEventListener('click', spy);
    el.querySelector<HTMLElement>('#anchor')!.click();
    expect(spy).not.toHaveBeenCalled();
  });

  it('should not prevent middle-click once enabled', () => {
    host.disabled.set(false);
    fixture.detectChanges();
    const event = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    el.querySelector<HTMLElement>('#anchor')!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('should re-block clicks after toggling disabled back on', async () => {
    host.disabled.set(false);
    fixture.detectChanges();
    host.disabled.set(true);
    fixture.detectChanges();
    el.querySelector<HTMLElement>('#host')!.click();
    await fixture.whenStable();
    expect(host.clicks).toBe(0);
    expect(router.url).toBe('/');
  });

  it('should remove its capture listeners when the host is destroyed', () => {
    const target = el.querySelector<HTMLElement>('#host')!;
    const remove = vi.spyOn(target, 'removeEventListener');
    fixture.destroy();
    const captured = remove.mock.calls.filter((c) => c[2] === true).map((c) => c[0]);
    expect(captured).toEqual(expect.arrayContaining(['click', 'auxclick']));
  });
});
