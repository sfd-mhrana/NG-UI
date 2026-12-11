import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SplitterComponent } from './splitter.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';

@Component({
  // FTemplateDirective must be imported here (not just via SplitterComponent)
  // since `fTemplate="panel"` is applied in THIS template's own compilation
  // scope — importing a component doesn't transitively expose directives
  // used inside its own template to the host that renders it.
  imports: [SplitterComponent, FTemplateDirective],
  template: `
    <f-splitter [panelSizes]="sizes" [minSizes]="minSizes">
      <ng-template fTemplate="panel">Left</ng-template>
      <ng-template fTemplate="panel">Right</ng-template>
    </f-splitter>
  `,
})
class TestHostComponent {
  sizes: number[] = [30, 70];
  minSizes: number[] = [];
}

describe('SplitterComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  function splitter(): SplitterComponent {
    return fixture.debugElement.query((n) => n.componentInstance instanceof SplitterComponent).componentInstance;
  }

  it('should initialize panel sizes from panelSizes normalized to 100', () => {
    expect(splitter().sizes()).toEqual([30, 70]);
  });

  it('should render one gutter between two panels', () => {
    expect(fixture.nativeElement.querySelectorAll('[role="separator"]').length).toBe(1);
  });

  it('should resize the pair via keyboard on the gutter, clamped by minSizes', () => {
    // Fresh fixture with minSizes set before the first detectChanges() —
    // see the note on the boundary test below for why.
    const resizeFixture = TestBed.createComponent(TestHostComponent);
    resizeFixture.componentInstance.minSizes = [10, 10];
    resizeFixture.detectChanges();
    const resizeSplitter = (): SplitterComponent =>
      resizeFixture.debugElement.query((n) => n.componentInstance instanceof SplitterComponent).componentInstance;

    const resizeStarts: unknown[] = [];
    const resizeEnds: unknown[] = [];
    resizeSplitter().onResizeStart.subscribe((e) => resizeStarts.push(e));
    resizeSplitter().onResizeEnd.subscribe((e) => resizeEnds.push(e));

    const gutter: HTMLElement = resizeFixture.nativeElement.querySelector('[role="separator"]');
    gutter.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }));
    resizeFixture.detectChanges();

    expect(resizeSplitter().sizes()[0]).toBeGreaterThan(30);
    expect(resizeStarts.length).toBe(1);
    expect(resizeEnds.length).toBe(1);
  });

  it('should not resize past the minSize boundary', () => {
    // Fresh fixture with sizes/minSizes set before the first detectChanges():
    // a component input rebound via a wrapping host's own field only
    // reliably re-reads on that fixture's first change-detection pass.
    const minSizeFixture = TestBed.createComponent(TestHostComponent);
    minSizeFixture.componentInstance.sizes = [10, 90];
    minSizeFixture.componentInstance.minSizes = [10, 5];
    minSizeFixture.detectChanges();
    const minSizeSplitter = (): SplitterComponent =>
      minSizeFixture.debugElement.query((n) => n.componentInstance instanceof SplitterComponent).componentInstance;

    const gutter: HTMLElement = minSizeFixture.nativeElement.querySelector('[role="separator"]');
    for (let i = 0; i < 10; i++) {
      gutter.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    }
    expect(minSizeSplitter().sizes()[0]).toBeGreaterThanOrEqual(10);
  });

  it('should compute gutterValueNow rounded to 2 decimals', () => {
    expect(splitter().gutterValueNow(0)).toBe(30);
  });
});
