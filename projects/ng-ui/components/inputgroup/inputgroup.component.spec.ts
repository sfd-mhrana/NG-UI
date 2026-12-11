import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputGroupAddonComponent, InputGroupComponent } from './inputgroup.component';

describe('InputGroupComponent', () => {
  let fixture: ComponentFixture<InputGroupComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InputGroupComponent] });
    fixture = TestBed.createComponent(InputGroupComponent);
  });

  it('should render as a stretching flex row', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.hostClass()).toContain('flex items-stretch w-full');
  });

  it('should append a custom styleClass', () => {
    fixture.componentRef.setInput('styleClass', 'my-group');
    fixture.detectChanges();
    expect(fixture.componentInstance.hostClass()).toContain('my-group');
  });
});

describe('InputGroupAddonComponent', () => {
  let fixture: ComponentFixture<InputGroupAddonComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InputGroupAddonComponent] });
    fixture = TestBed.createComponent(InputGroupAddonComponent);
  });

  it('should render as a centered addon', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.hostClass()).toContain('inline-flex items-center justify-center');
  });
});
