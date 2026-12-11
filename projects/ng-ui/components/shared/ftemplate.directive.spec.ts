import { Component, viewChild, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgTemplateOutlet } from '@angular/common';
import { FTemplateDirective } from './ftemplate.directive';

@Component({
  imports: [FTemplateDirective, NgTemplateOutlet],
  template: `
    <ng-template fTemplate="header">Header content</ng-template>
    <ng-template fTemplate>Unnamed</ng-template>
    <ng-template fTemplate="item" let-name>Item {{ name }}</ng-template>
    <div id="out"><ng-container *ngTemplateOutlet="items()[2].templateRef; context: { $implicit: 'A' }" /></div>
  `,
})
class TestHostComponent {
  readonly dir = viewChild.required(FTemplateDirective);
  readonly items = viewChildren(FTemplateDirective);
}

describe('FTemplateDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('should expose the fTemplate name input', () => {
    expect(fixture.componentInstance.dir().fTemplate()).toBe('header');
  });

  it('should expose the underlying TemplateRef', () => {
    expect(fixture.componentInstance.dir().templateRef).toBeTruthy();
  });

  it('should default the name to an empty string when the attribute has no value', () => {
    expect(fixture.componentInstance.items()[1].fTemplate()).toBe('');
  });

  it('should collect every template in declaration order', () => {
    expect(fixture.componentInstance.items().map((d) => d.fTemplate())).toEqual(['header', '', 'item']);
  });

  it('should render its TemplateRef with a context', () => {
    expect(fixture.nativeElement.querySelector('#out').textContent.trim()).toBe('Item A');
  });

  it('should not render template content by itself', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Header content');
  });
});
