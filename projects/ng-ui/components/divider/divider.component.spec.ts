import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DividerComponent } from './divider.component';

describe('DividerComponent', () => {
  let fixture: ComponentFixture<DividerComponent>;
  let component: DividerComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DividerComponent] });
    fixture = TestBed.createComponent(DividerComponent);
    component = fixture.componentInstance;
  });

  it('should expose a separator role and aria-orientation', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.getAttribute('role')).toBe('separator');
    expect(fixture.nativeElement.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('should use a border-top segment class for horizontal layout', () => {
    fixture.detectChanges();
    expect(component.segmentClass()).toContain('border-t');
  });

  it('should use a border-left segment class for vertical layout', () => {
    fixture.componentRef.setInput('layout', 'vertical');
    fixture.detectChanges();
    expect(component.segmentClass()).toContain('border-l');
    expect(fixture.nativeElement.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('should map the dashed/dotted type to the corresponding border style', () => {
    fixture.componentRef.setInput('type', 'dashed');
    fixture.detectChanges();
    expect(component.segmentClass()).toContain('border-dashed');
  });

  it('should give the leading segment a fixed width when align is left (horizontal)', () => {
    fixture.componentRef.setInput('align', 'left');
    fixture.detectChanges();
    expect(component.beforeClass()).toContain('flex-none w-8');
    expect(component.afterClass()).toBe('flex-1');
  });
});
