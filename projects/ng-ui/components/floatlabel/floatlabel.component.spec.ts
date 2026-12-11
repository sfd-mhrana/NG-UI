import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FloatLabelComponent } from './floatlabel.component';

describe('FloatLabelComponent', () => {
  let fixture: ComponentFixture<FloatLabelComponent>;
  let component: FloatLabelComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FloatLabelComponent] });
    fixture = TestBed.createComponent(FloatLabelComponent);
    component = fixture.componentInstance;
  });

  it('should default to the "over" variant class', () => {
    fixture.detectChanges();
    expect(component.hostClass()).toContain('f-floatlabel-over');
  });

  it('should switch to the "in" variant class', () => {
    fixture.componentRef.setInput('variant', 'in');
    fixture.detectChanges();
    expect(component.hostClass()).toContain('f-floatlabel-in');
  });

  it('should append a custom styleClass', () => {
    fixture.componentRef.setInput('styleClass', 'custom');
    fixture.detectChanges();
    expect(component.hostClass()).toContain('custom');
  });
});
