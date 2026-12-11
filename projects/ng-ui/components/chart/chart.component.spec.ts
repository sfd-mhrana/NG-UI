import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChartComponent } from './chart.component';

describe('ChartComponent', () => {
  let fixture: ComponentFixture<ChartComponent>;
  let component: ChartComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ChartComponent] });
    fixture = TestBed.createComponent(ChartComponent);
    component = fixture.componentInstance;
  });

  it('should render a canvas element with the configured aria-label', () => {
    fixture.componentRef.setInput('ariaLabel', 'Sales chart');
    fixture.detectChanges();
    const canvas: HTMLCanvasElement = fixture.nativeElement.querySelector('canvas');
    expect(canvas).toBeTruthy();
    expect(canvas.getAttribute('aria-label')).toBe('Sales chart');
  });

  it('should create the underlying Chart.js instance on init', () => {
    fixture.componentRef.setInput('data', { labels: ['A', 'B'], datasets: [{ data: [1, 2] }] });
    fixture.detectChanges();
    // jsdom has no layout engine (getBoundingClientRect always returns a
    // zeroed rect), so Chart.js always resizes the canvas to 0x0 here even
    // with the `canvas` npm package backing real 2D rendering. Assert the
    // real canvas/context wiring instead of pixel content, which jsdom can
    // never produce.
    expect(component.getCanvas()).toBeTruthy();
    expect(component.getCanvas()?.getContext('2d')).toBeTruthy();
    expect(component.getBase64Image()).toMatch(/^data:/);
  });

  it('should destroy the chart without throwing when the component is destroyed', () => {
    fixture.componentRef.setInput('data', { labels: ['A'], datasets: [{ data: [1] }] });
    fixture.detectChanges();
    expect(() => fixture.destroy()).not.toThrow();
  });

  it('should apply a custom styleClass to the host', () => {
    fixture.componentRef.setInput('styleClass', 'my-chart');
    fixture.detectChanges();
    expect(component.hostClass()).toContain('my-chart');
  });
});
