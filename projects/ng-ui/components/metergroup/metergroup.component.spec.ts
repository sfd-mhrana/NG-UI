import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MeterGroupComponent, MeterItem } from './metergroup.component';

describe('MeterGroupComponent', () => {
  let fixture: ComponentFixture<MeterGroupComponent>;
  let component: MeterGroupComponent;

  const values: MeterItem[] = [
    { label: 'Used', value: 30, severity: 'success' },
    { label: 'Reserved', value: 20, color: '#ff0000' },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MeterGroupComponent] });
    fixture = TestBed.createComponent(MeterGroupComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('values', values);
    fixture.detectChanges();
  });

  it('should compute the percent for each value against min/max', () => {
    expect(component.percent(50)).toBe(50);
    fixture.componentRef.setInput('max', 200);
    fixture.detectChanges();
    expect(component.percent(50)).toBe(25);
  });

  it('should clamp percent within [0, 100]', () => {
    expect(component.percent(-10)).toBe(0);
    expect(component.percent(1000)).toBe(100);
  });

  it('should compute the total percent across all values', () => {
    expect(component.totalPercent()).toBe(50);
  });

  it('should use an explicit color over the severity mapping', () => {
    expect(component.segmentColor(values[1])).toBe('#ff0000');
  });

  it('should map severity to a color when no explicit color is set', () => {
    expect(component.segmentColor(values[0])).toBe('var(--f-green-500)');
  });

  it('should fall back to the primary color with neither color nor severity', () => {
    expect(component.segmentColor({ label: 'X', value: 1 })).toBe('var(--color-primary)');
  });

  it('should render a default label row per value', () => {
    const labels = fixture.nativeElement.querySelectorAll('.flex.items-center.gap-2.text-sm');
    expect(labels.length).toBe(2);
  });

  it('should render meter segments only for values greater than 0', () => {
    fixture.componentRef.setInput('values', [{ label: 'Zero', value: 0 }, { label: 'Some', value: 10 }]);
    fixture.detectChanges();
    const container = fixture.nativeElement.querySelector('[role="meter"] > div > div:nth-child(1)');
    expect(container.children.length).toBe(1);
  });

  it('should use a vertical container layout when orientation is vertical', () => {
    fixture.componentRef.setInput('orientation', 'vertical');
    fixture.detectChanges();
    expect(component.containerClass()).toContain('inline-flex items-end');
  });
});
