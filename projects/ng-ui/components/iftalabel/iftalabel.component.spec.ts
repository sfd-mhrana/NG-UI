import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IftaLabelComponent } from './iftalabel.component';

describe('IftaLabelComponent', () => {
  let fixture: ComponentFixture<IftaLabelComponent>;
  let component: IftaLabelComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [IftaLabelComponent] });
    fixture = TestBed.createComponent(IftaLabelComponent);
    component = fixture.componentInstance;
  });

  it('should apply the base block/full-width host class', () => {
    fixture.detectChanges();
    expect(component.hostClass()).toContain('relative block w-full');
  });

  it('should append a custom styleClass', () => {
    fixture.componentRef.setInput('styleClass', 'my-ifta');
    fixture.detectChanges();
    expect(component.hostClass()).toContain('my-ifta');
  });
});
