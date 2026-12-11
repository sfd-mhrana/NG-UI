import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FButtonDirective } from './f-button.directive';

@Component({
  imports: [FButtonDirective],
  template: `<button fButton [label]="label" [icon]="icon" [iconPos]="iconPos" [loading]="loading" [ariaLabel]="ariaLabel"></button>`,
})
class TestHostComponent {
  label = 'Save';
  icon = '';
  iconPos: 'left' | 'right' | 'top' | 'bottom' = 'left';
  loading = false;
  ariaLabel = '';
}

describe('FButtonDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    fixture = TestBed.createComponent(TestHostComponent);
  });

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  it('should render a label span from the label input', () => {
    fixture.detectChanges();
    expect(button().querySelector('span')?.textContent).toBe('Save');
  });

  it('should render a ui-icon with the Lucide svg before the label when iconPos is left', () => {
    fixture.componentInstance.icon = 'save';
    fixture.detectChanges();
    const children = Array.from(button().children);
    expect(children[0].tagName).toBe('UI-ICON');
    expect(children[0].classList).toContain('shrink-0');
    expect(children[0].querySelector('svg')).toBeTruthy();
    expect(children[1].textContent).toBe('Save');
  });

  it('should render the icon after the label when iconPos is right', () => {
    fixture.componentInstance.icon = 'save';
    fixture.componentInstance.iconPos = 'right';
    fixture.detectChanges();
    const children = Array.from(button().children);
    expect(children[children.length - 1].tagName).toBe('UI-ICON');
  });

  it('should render only the label (no icon node) when the icon input is empty', () => {
    // A separate fixture whose only input change happens before the single
    // detectChanges() call, matching the icon-set fixture below for comparison.
    const noIconFixture = TestBed.createComponent(TestHostComponent);
    noIconFixture.detectChanges();
    const btn: HTMLButtonElement = noIconFixture.nativeElement.querySelector('button');
    expect(btn.children.length).toBe(1);
    expect(btn.querySelector('span')?.textContent).toBe('Save');
  });

  it('should render a spinning loader-circle ui-icon while loading', () => {
    fixture.componentInstance.loading = true;
    fixture.detectChanges();
    const icon = button().querySelector('ui-icon');
    expect(icon?.querySelector('svg')).toBeTruthy();
    expect(icon?.innerHTML).toContain('animate-spin');
  });

  it('should replace the icon instead of stacking nodes when inputs change', () => {
    fixture.componentInstance.icon = 'save';
    fixture.detectChanges();
    fixture.componentInstance.icon = 'trash-2';
    fixture.detectChanges();
    expect(button().querySelectorAll('ui-icon').length).toBe(1);
    expect(button().querySelectorAll('span').length).toBe(1);
  });

  it('should set aria-label from ariaLabel input, falling back to icon when no label', () => {
    fixture.componentInstance.ariaLabel = 'Custom label';
    fixture.detectChanges();
    expect(button().getAttribute('aria-label')).toBe('Custom label');
  });

  it('should fall back aria-label to the icon name when there is no label or explicit ariaLabel', () => {
    fixture.componentInstance.label = '';
    fixture.componentInstance.icon = 'trash';
    fixture.detectChanges();
    expect(button().getAttribute('aria-label')).toBe('trash');
  });
});
