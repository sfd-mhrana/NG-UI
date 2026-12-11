import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputTextDirective } from './input-text.directive';
import { IconFieldComponent } from '../iconfield/iconfield.component';

@Component({
  imports: [InputTextDirective],
  template: `<input fInputText [invalid]="invalid" [touched]="touched" [variant]="variant" [size]="size" [fluid]="fluid" />`,
})
class TestHostComponent {
  invalid = false;
  touched = true;
  variant: 'outlined' | 'filled' = 'outlined';
  size: 'small' | 'large' | null = null;
  fluid = true;
}

describe('InputTextDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
  });

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input');
  }

  it('should apply full-width and default outlined styling', () => {
    fixture.detectChanges();
    expect(input().className).toContain('w-full');
    expect(input().className).toContain('bg-(--f-form-field-background)');
  });

  it('should not mark aria-invalid when invalid but not yet touched', () => {
    fixture.componentInstance.invalid = true;
    fixture.componentInstance.touched = false;
    fixture.detectChanges();
    expect(input().getAttribute('aria-invalid')).toBeNull();
  });

  it('should mark aria-invalid when both invalid and touched', () => {
    // Set both from the start (rather than flipping `touched` after an
    // initial render) since a directive's input only reliably re-reads a
    // rebound host field on the fixture's first detectChanges() call.
    fixture.componentInstance.invalid = true;
    fixture.componentInstance.touched = true;
    fixture.detectChanges();
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('should switch to filled variant background', () => {
    fixture.componentInstance.variant = 'filled';
    fixture.detectChanges();
    expect(input().className).toContain('bg-(--f-form-field-filled-background)');
  });

  it('should use compact width class when fluid is false', () => {
    fixture.componentInstance.fluid = false;
    fixture.detectChanges();
    expect(input().className).toContain('w-auto');
  });

  it('should use larger text/padding classes for the large size', () => {
    fixture.componentInstance.size = 'large';
    fixture.detectChanges();
    expect(input().className).toContain('text-base');
    expect(input().className).toContain('f-field-lg');
  });
});

@Component({
  imports: [InputTextDirective, IconFieldComponent],
  template: `<f-iconfield><input fInputText /></f-iconfield>`,
})
class WithIconFieldHost {}

describe('InputTextDirective inside f-iconfield', () => {
  it('should add left padding for the icon slot', () => {
    TestBed.configureTestingModule({ imports: [WithIconFieldHost] });
    const fixture = TestBed.createComponent(WithIconFieldHost);
    fixture.detectChanges();
    const iconField: HTMLElement = fixture.nativeElement.querySelector('f-iconfield');
    expect(iconField.className).toContain('[&_input]:pl-[calc(var(--f-field-padding-x)+1.5rem)]');
  });
});
