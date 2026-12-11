import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TagComponent } from './tag.component';

describe('TagComponent', () => {
  let fixture: ComponentFixture<TagComponent>;
  let component: TagComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TagComponent] });
    fixture = TestBed.createComponent(TagComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the value text', () => {
    fixture.componentRef.setInput('value', 'New');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('New');
  });

  it('should apply severity-based classes by default (rounded-lg)', () => {
    fixture.componentRef.setInput('severity', 'success');
    fixture.detectChanges();
    expect(component.classes()).toContain('rounded-lg');
  });

  it('should apply rounded-full class when rounded is set', () => {
    fixture.componentRef.setInput('rounded', true);
    fixture.detectChanges();
    expect(component.classes()).toContain('rounded-full');
  });

  it('should compute colorBackground as a hex-alpha value when color is set', () => {
    fixture.componentRef.setInput('color', '#ff0000');
    fixture.detectChanges();
    expect(component.colorBackground()).toBe('#ff000022');
  });

  it('should return null colorBackground when color is not set', () => {
    expect(component.colorBackground()).toBeNull();
  });

  it('should render an icon when icon input is set', () => {
    fixture.componentRef.setInput('icon', 'star');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
  });
});
