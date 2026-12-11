import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiIconComponent } from './ui-icon.component';

describe('UiIconComponent', () => {
  let fixture: ComponentFixture<UiIconComponent>;
  let component: UiIconComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [UiIconComponent] });
    fixture = TestBed.createComponent(UiIconComponent);
    component = fixture.componentInstance;
  });

  it('should render nothing when no name is set', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg')).toBeNull();
  });

  it('should render an svg for a direct lucide name', () => {
    fixture.componentRef.setInput('name', 'search');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
  });

  it('should map a legacy PrimeIcons name to its lucide equivalent', () => {
    fixture.componentRef.setInput('name', 'times');
    fixture.detectChanges();
    expect(component.lucideName()).toBe('x');
  });

  it('should pass through a name with no legacy mapping unchanged', () => {
    // 'rocket' is a real lucide icon with no entry in PI_TO_LUCIDE, so it
    // should resolve as-is (unlike 'times' -> 'x' above) and still render.
    fixture.componentRef.setInput('name', 'rocket');
    fixture.detectChanges();
    expect(component.lucideName()).toBe('rocket');
    expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
  });

  it('should add the spin animation class when spin is true', () => {
    fixture.componentRef.setInput('name', 'loader-circle');
    fixture.componentRef.setInput('spin', true);
    fixture.detectChanges();
    expect(component.iconClass()).toContain('animate-spin');
  });

  it('should add a fill class when fill is true or the name is star-fill', () => {
    fixture.componentRef.setInput('name', 'star-fill');
    fixture.detectChanges();
    expect(component.iconClass()).toContain('fill-current');
  });

  it('should map severity to the corresponding text color class', () => {
    fixture.componentRef.setInput('name', 'check');
    fixture.componentRef.setInput('severity', 'danger');
    fixture.detectChanges();
    expect(component.iconClass()).toContain('text-red-600');
  });

  it('should default to 1em so the icon scales with its ambient font-size', () => {
    fixture.componentRef.setInput('name', 'check');
    fixture.detectChanges();
    expect(component.resolvedSize()).toBe('1em');
    expect(fixture.nativeElement.querySelector('svg')?.getAttribute('width')).toBe('1em');
  });

  it('should render at an explicit pixel size when the size input is set', () => {
    fixture.componentRef.setInput('name', 'check');
    fixture.componentRef.setInput('size', 24);
    fixture.detectChanges();
    expect(component.resolvedSize()).toBe(24);
    expect(fixture.nativeElement.querySelector('svg')?.getAttribute('width')).toBe('24');
  });
});
