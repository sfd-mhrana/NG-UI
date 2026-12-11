import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProgressSpinnerComponent } from './progressspinner.component';

describe('ProgressSpinnerComponent', () => {
  let fixture: ComponentFixture<ProgressSpinnerComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ProgressSpinnerComponent] });
    fixture = TestBed.createComponent(ProgressSpinnerComponent);
  });

  it('should expose progressbar role and aria-busy', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('role')).toBe('progressbar');
    expect(fixture.nativeElement.getAttribute('aria-busy')).toBe('true');
  });

  it('should size the svg from the size input', () => {
    fixture.componentRef.setInput('size', 60);
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg');
    expect(svg.getAttribute('width')).toBe('60');
    expect(svg.getAttribute('height')).toBe('60');
  });

  it('should set the stroke width on both circles', () => {
    fixture.componentRef.setInput('strokeWidth', 6);
    fixture.detectChanges();
    const circles = fixture.nativeElement.querySelectorAll('circle');
    expect(circles[0].getAttribute('stroke-width')).toBe('6');
    expect(circles[1].getAttribute('stroke-width')).toBe('6');
  });

  it('should set aria-label when provided', () => {
    fixture.componentRef.setInput('ariaLabel', 'Loading');
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('aria-label')).toBe('Loading');
  });
});
