import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TextareaDirective } from './textarea.directive';

@Component({
  imports: [TextareaDirective],
  template: `<textarea fTextarea [invalid]="invalid" [touched]="touched" [variant]="variant" [fluid]="fluid" [autoResize]="autoResize"></textarea>`,
})
class TestHostComponent {
  invalid = false;
  touched = false;
  variant: 'outlined' | 'filled' = 'outlined';
  fluid = false;
  autoResize = false;
}

describe('TextareaDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  function textarea(): HTMLTextAreaElement {
    return fixture.nativeElement.querySelector('textarea');
  }

  it('should create', () => {
    expect(textarea()).toBeTruthy();
  });

  it('should emit onResize and grow the height on input when autoResize is true', () => {
    const resizeFixture = TestBed.createComponent(TestHostComponent);
    resizeFixture.componentInstance.autoResize = true;
    resizeFixture.detectChanges();
    const el: HTMLTextAreaElement = resizeFixture.nativeElement.querySelector('textarea');
    document.body.appendChild(resizeFixture.nativeElement);

    const events: void[] = [];
    const directive = resizeFixture.debugElement
      .query((n) => n.injector.get(TextareaDirective, null) !== null)
      .injector.get(TextareaDirective);
    directive.onResize.subscribe(() => events.push(undefined));

    el.value = 'line1\nline2\nline3';
    el.dispatchEvent(new Event('input'));

    expect(events.length).toBe(1);
    expect(el.style.height).toBeTruthy();
  });

  it('should not resize on input when autoResize is false', () => {
    const el = textarea();
    const before = el.style.height;
    el.value = 'line1\nline2';
    el.dispatchEvent(new Event('input'));
    expect(el.style.height).toBe(before);
  });
});
