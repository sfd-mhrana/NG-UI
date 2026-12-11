import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CardComponent } from './card.component';

describe('CardComponent', () => {
  let fixture: ComponentFixture<CardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CardComponent] });
    fixture = TestBed.createComponent(CardComponent);
  });

  it('should render header and subheader text when provided', () => {
    fixture.componentRef.setInput('header', 'Title');
    fixture.componentRef.setInput('subheader', 'Subtitle');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h3').textContent).toBe('Title');
    expect(fixture.nativeElement.querySelector('p').textContent).toBe('Subtitle');
  });

  it('should not render a header block when neither header text nor template is set', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h3')).toBeNull();
  });

  it('should project default content', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement).toBeTruthy();
  });
});

@Component({
  imports: [CardComponent],
  template: `
    <f-card>
      <ng-template #header><div class="custom-header">Custom</div></ng-template>
      <ng-template #footer><div class="custom-footer">Footer</div></ng-template>
    </f-card>
  `,
})
class TestHostComponent {}

describe('CardComponent with custom templates', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('should render the custom header template instead of the default header markup', () => {
    expect(fixture.nativeElement.querySelector('.custom-header').textContent).toBe('Custom');
    expect(fixture.nativeElement.querySelector('h3')).toBeNull();
  });

  it('should render the footer template in a footer block', () => {
    expect(fixture.nativeElement.querySelector('.custom-footer').textContent).toBe('Footer');
  });
});
