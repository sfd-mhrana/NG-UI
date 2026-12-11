import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputIconComponent } from './inputicon.component';

describe('InputIconComponent', () => {
  let fixture: ComponentFixture<InputIconComponent>;
  let component: InputIconComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InputIconComponent] });
    fixture = TestBed.createComponent(InputIconComponent);
    component = fixture.componentInstance;
  });

  it('should not render an icon when no name is set', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ui-icon')).toBeNull();
  });

  it('should render the icon when a name is set', () => {
    fixture.componentRef.setInput('icon', 'search');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ui-icon')).toBeTruthy();
  });

  it('should render the icon at a fixed 17px so it aligns with the field regardless of ambient font-size', () => {
    fixture.componentRef.setInput('icon', 'search');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg')?.getAttribute('width')).toBe('17');
  });

  it('should position on the left by default and right when set', () => {
    fixture.detectChanges();
    expect(component.hostClass()).toContain('left-(--f-field-padding-x)');

    fixture.componentRef.setInput('position', 'right');
    fixture.detectChanges();
    expect(component.hostClass()).toContain('right-(--f-field-padding-x)');
  });
});
