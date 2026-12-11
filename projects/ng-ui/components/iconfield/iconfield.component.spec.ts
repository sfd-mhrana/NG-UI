import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IconFieldComponent } from './iconfield.component';
import { InputIconComponent } from '../inputicon/inputicon.component';

describe('IconFieldComponent', () => {
  let fixture: ComponentFixture<IconFieldComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [IconFieldComponent] });
    fixture = TestBed.createComponent(IconFieldComponent);
  });

  it('should pad for a left-positioned icon by default (no projected icon, no explicit position)', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.hostClass()).toContain('[&_input]:pl-[calc(var(--f-field-padding-x)+1.5rem)]');
  });

  it('should use an explicit iconPosition input over the default', () => {
    fixture.componentRef.setInput('iconPosition', 'right');
    fixture.detectChanges();
    expect(fixture.componentInstance.hostClass()).toContain('[&_input]:pr-[calc(var(--f-field-padding-x)+1.5rem)]');
  });
});

@Component({
  imports: [IconFieldComponent, InputIconComponent],
  template: `<f-iconfield><f-inputicon icon="search" position="right" /></f-iconfield>`,
})
class TestHostComponent {}

describe('IconFieldComponent with a projected f-inputicon', () => {
  it("should infer the padding side from the projected icon's own position", () => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const iconField = fixture.debugElement.query((n) => n.componentInstance instanceof IconFieldComponent)
      .componentInstance as IconFieldComponent;
    expect(iconField.hostClass()).toContain('[&_input]:pr-[calc(var(--f-field-padding-x)+1.5rem)]');
  });
});
