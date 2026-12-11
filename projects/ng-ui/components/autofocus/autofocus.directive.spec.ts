import { Component, PLATFORM_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AutoFocusDirective } from './autofocus.directive';

@Component({
  imports: [AutoFocusDirective],
  template: `
    @if (show()) {
      <input id="cond" [fAutoFocus]="enabled()" />
    }
    <button id="attr" fAutoFocus="false"></button>
  `,
})
class TestHostComponent {
  readonly enabled = signal(true);
  readonly show = signal(true);
}

@Component({
  imports: [AutoFocusDirective],
  template: `<input fAutoFocus />`,
})
class BareAttributeHostComponent {}

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('AutoFocusDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  function create(platform = 'browser'): void {
    TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [{ provide: PLATFORM_ID, useValue: platform }],
    });
    fixture = TestBed.createComponent(TestHostComponent);
    document.body.appendChild(fixture.nativeElement);
  }

  afterEach(() => {
    fixture?.nativeElement.remove();
  });

  function input(): HTMLInputElement | null {
    return fixture.nativeElement.querySelector('#cond');
  }

  it('should focus the host element when enabled', async () => {
    create();
    fixture.detectChanges();
    await flush();
    expect(document.activeElement).toBe(input());
  });

  it('should not focus the host element when disabled', async () => {
    create();
    fixture.componentInstance.enabled.set(false);
    fixture.detectChanges();
    await flush();
    expect(document.activeElement).not.toBe(input());
  });

  it('should treat the string "false" attribute as disabled', async () => {
    create();
    fixture.componentInstance.enabled.set(false);
    fixture.detectChanges();
    await flush();
    expect(document.activeElement).not.toBe(fixture.nativeElement.querySelector('#attr'));
  });

  it('should focus once the input flips from false to true', async () => {
    create();
    fixture.componentInstance.enabled.set(false);
    fixture.detectChanges();
    await flush();
    fixture.componentInstance.enabled.set(true);
    fixture.detectChanges();
    await flush();
    expect(document.activeElement).toBe(input());
  });

  it('should focus an element that appears later behind @if', async () => {
    create();
    fixture.componentInstance.show.set(false);
    fixture.detectChanges();
    await flush();
    expect(input()).toBeNull();
    fixture.componentInstance.show.set(true);
    fixture.detectChanges();
    await flush();
    expect(document.activeElement).toBe(input());
  });

  it('should not throw if the element is removed before the microtask runs', async () => {
    create();
    fixture.detectChanges();
    fixture.componentInstance.show.set(false);
    fixture.detectChanges();
    await expect(flush()).resolves.toBeUndefined();
  });

  it('should not focus on the server', async () => {
    create('server');
    const spy = vi.spyOn(HTMLElement.prototype, 'focus');
    fixture.detectChanges();
    await flush();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('should default to enabled for a bare attribute', async () => {
    TestBed.configureTestingModule({ imports: [BareAttributeHostComponent] });
    const bare = TestBed.createComponent(BareAttributeHostComponent);
    document.body.appendChild(bare.nativeElement);
    bare.detectChanges();
    await flush();
    expect(document.activeElement).toBe(bare.nativeElement.querySelector('input'));
    bare.nativeElement.remove();
  });
});
