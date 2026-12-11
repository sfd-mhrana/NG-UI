import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToolbarComponent } from './toolbar.component';

@Component({
    imports: [ToolbarComponent],
    template: `
    <f-toolbar>
      <span start>Start content</span>
      <span center>Center content</span>
      <span end>End content</span>
    </f-toolbar>
  `,
})
class TestHostComponent {
}

describe('ToolbarComponent', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
    });

    it('should render with role toolbar', () => {
        expect(fixture.nativeElement.querySelector('[role="toolbar"]')).toBeTruthy();
    });

    it('should project start, center, and end content', () => {
        const text = fixture.nativeElement.textContent;
        expect(text).toContain('Start content');
        expect(text).toContain('Center content');
        expect(text).toContain('End content');
    });
});

describe('ToolbarComponent styling', () => {
    let fixture: ComponentFixture<ToolbarComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ToolbarComponent] });
        fixture = TestBed.createComponent(ToolbarComponent);
        fixture.detectChanges();
    });

    it('should apply styleClass and style inputs', () => {
        fixture.componentRef.setInput('styleClass', 'my-toolbar');
        fixture.componentRef.setInput('style', { 'margin-top': '4px' });
        fixture.detectChanges();
        const el: HTMLElement = fixture.nativeElement.querySelector('[role="toolbar"]');
        expect(el.classList.contains('my-toolbar')).toBe(true);
        expect(el.style.marginTop).toBe('4px');
    });
});
