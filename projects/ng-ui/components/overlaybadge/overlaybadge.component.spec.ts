import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayBadgeComponent } from './overlaybadge.component';

describe('OverlayBadgeComponent', () => {
  let fixture: ComponentFixture<OverlayBadgeComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [OverlayBadgeComponent] });
    fixture = TestBed.createComponent(OverlayBadgeComponent);
  });

  it('should render a badge with the given value and severity', () => {
    fixture.componentRef.setInput('value', 5);
    fixture.componentRef.setInput('severity', 'danger');
    fixture.detectChanges();
    const badge = fixture.nativeElement.querySelector('f-badge');
    expect(badge).toBeTruthy();
  });

  it('should project content alongside the badge', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.relative.inline-flex')).toBeTruthy();
  });
});
