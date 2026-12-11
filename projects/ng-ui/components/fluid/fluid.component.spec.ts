import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FluidComponent } from './fluid.component';

describe('FluidComponent', () => {
  let fixture: ComponentFixture<FluidComponent>;
  let component: FluidComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FluidComponent] });
    fixture = TestBed.createComponent(FluidComponent);
    component = fixture.componentInstance;
  });

  it('should apply full-width descendant selectors for form controls', () => {
    fixture.detectChanges();
    expect(component.hostClass()).toContain('[&_input]:w-full');
    expect(component.hostClass()).toContain('[&_f-select]:w-full');
  });

  it('should append a custom styleClass', () => {
    fixture.componentRef.setInput('styleClass', 'my-fluid');
    fixture.detectChanges();
    expect(component.hostClass()).toContain('my-fluid');
  });
});
