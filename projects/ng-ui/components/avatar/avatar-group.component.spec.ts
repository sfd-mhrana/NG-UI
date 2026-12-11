import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarGroupComponent } from './avatar-group.component';

describe('AvatarGroupComponent', () => {
  let fixture: ComponentFixture<AvatarGroupComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AvatarGroupComponent] });
    fixture = TestBed.createComponent(AvatarGroupComponent);
  });

  it('should render with group role and overlapping layout classes', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.getAttribute('role')).toBe('group');
    expect(el.querySelector('div')?.className).toContain('-space-x-2');
  });

  it('should append a custom styleClass', () => {
    fixture.componentRef.setInput('styleClass', 'custom-group');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('div').className).toContain('custom-group');
  });

  it('should apply an inline style object', () => {
    fixture.componentRef.setInput('style', { gap: '4px' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('div').style.gap).toBe('4px');
  });
});
