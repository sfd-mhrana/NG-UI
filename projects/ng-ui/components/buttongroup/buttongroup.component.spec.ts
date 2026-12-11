import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ButtonGroupComponent } from './buttongroup.component';

describe('ButtonGroupComponent', () => {
  let fixture: ComponentFixture<ButtonGroupComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ButtonGroupComponent] });
    fixture = TestBed.createComponent(ButtonGroupComponent);
  });

  it('should expose a group role', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('role')).toBe('group');
  });

  it('should set aria-label when provided', () => {
    fixture.componentRef.setInput('ariaLabel', 'Text formatting');
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('aria-label')).toBe('Text formatting');
  });

  it('should not set aria-label when not provided', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('aria-label')).toBeNull();
  });
});
