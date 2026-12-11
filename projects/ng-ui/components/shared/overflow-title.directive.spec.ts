import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OverflowTitleDirective } from './overflow-title.directive';

@Component({
  imports: [OverflowTitleDirective],
  template: `<span fOverflowTitle>{{ text() }}</span>`,
})
class HostComponent {
  readonly text = signal('  has any of (multi-select)  ');
}

function setup(text?: string) {
  const fixture = TestBed.createComponent(HostComponent);
  if (text !== undefined) fixture.componentInstance.text.set(text);
  fixture.detectChanges();
  const span = fixture.nativeElement.querySelector('span') as HTMLElement;
  return { fixture, span };
}

function hover(span: HTMLElement, scrollWidth: number, clientWidth: number): HTMLElement {
  Object.defineProperty(span, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(span, 'clientWidth', { configurable: true, value: clientWidth });
  span.dispatchEvent(new MouseEvent('mouseenter'));
  return span;
}

describe('OverflowTitleDirective', () => {
  it('shows the full text as the title when the text is cut off', () => {
    expect(hover(setup().span, 200, 120).title).toBe('has any of (multi-select)');
  });

  it('shows no title when the whole text fits', () => {
    expect(hover(setup().span, 120, 120).hasAttribute('title')).toBe(false);
  });

  it('drops a stale title once the text fits again', () => {
    const span = hover(setup().span, 200, 120);
    hover(span, 100, 120);
    expect(span.hasAttribute('title')).toBe(false);
  });

  it('shows no title for whitespace-only text even when overflowing', () => {
    expect(hover(setup('    ').span, 200, 10).hasAttribute('title')).toBe(false);
  });

  it('shows no title for empty text', () => {
    expect(hover(setup('').span, 200, 10).hasAttribute('title')).toBe(false);
  });

  it('does nothing until hovered', () => {
    const { span } = setup();
    Object.defineProperty(span, 'scrollWidth', { configurable: true, value: 500 });
    Object.defineProperty(span, 'clientWidth', { configurable: true, value: 10 });
    expect(span.hasAttribute('title')).toBe(false);
  });

  it('picks up updated text on the next hover', () => {
    const { fixture, span } = setup();
    hover(span, 200, 120);
    fixture.componentInstance.text.set('changed');
    fixture.detectChanges();
    hover(span, 200, 120);
    expect(span.title).toBe('changed');
  });

  it('sets markup-like text as a plain title attribute without parsing it', () => {
    const { span } = setup('<img src=x onerror=alert(1)>');
    hover(span, 200, 10);
    expect(span.title).toBe('<img src=x onerror=alert(1)>');
    expect(span.querySelector('img')).toBeNull();
  });
});
