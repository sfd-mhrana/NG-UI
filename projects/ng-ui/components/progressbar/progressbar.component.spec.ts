import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProgressbarComponent } from './progressbar.component';

describe('ProgressbarComponent', () => {
  let fixture: ComponentFixture<ProgressbarComponent>;
  let component: ProgressbarComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ProgressbarComponent] });
    fixture = TestBed.createComponent(ProgressbarComponent);
    component = fixture.componentInstance;
  });

  it('should set aria-valuenow to the value in determinate mode', () => {
    fixture.componentRef.setInput('value', 42);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('42');
  });

  it('should not set aria-valuenow in indeterminate mode', () => {
    fixture.componentRef.setInput('mode', 'indeterminate');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBeNull();
  });

  it('should show the value label by default', () => {
    fixture.componentRef.setInput('value', 30);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('30%');
  });

  it('should hide the value label when showValue is false', () => {
    fixture.componentRef.setInput('value', 30);
    fixture.componentRef.setInput('showValue', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });

  it('should map severity to the corresponding bar color class', () => {
    fixture.componentRef.setInput('severity', 'danger');
    fixture.detectChanges();
    expect(component.barClass()).toContain('bg-red-500');
  });

  it('should use a custom color over severity when set', () => {
    fixture.componentRef.setInput('color', '#123456');
    fixture.detectChanges();
    expect(component.barStyle()).toEqual({ background: '#123456' });
  });

  it('should use a custom unit suffix', () => {
    fixture.componentRef.setInput('value', 5);
    fixture.componentRef.setInput('unit', ' MB');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('5 MB');
  });
});
