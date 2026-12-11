import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { DynamicDialogComponent } from './dynamicdialog.component';
import { DYNAMIC_DIALOG_DATA, DYNAMIC_DIALOG_REF, DynamicDialogService } from './dynamicdialog.service';

@Component({
  template: `<p>{{ data }}</p>`,
})
class ContentComponent {
  data = 'hello';
}

describe('DynamicDialogComponent', () => {
  let fixture: ComponentFixture<DynamicDialogComponent>;
  let service: DynamicDialogService;
  let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    overlayStack = {
      open: vi.fn().mockReturnValue(1000),
      lockScroll: vi.fn(),
      unlockScroll: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [DynamicDialogComponent],
      providers: [{ provide: OverlayStackService, useValue: overlayStack }],
    });
    fixture = TestBed.createComponent(DynamicDialogComponent);
    service = TestBed.inject(DynamicDialogService);
    fixture.detectChanges();
  });

  it('should render nothing when no dialogs are open', () => {
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('should render a dialog panel with the header when opened', () => {
    service.open(ContentComponent, { header: 'Details' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').textContent.trim()).toBe('Details');
  });

  it('should stack multiple open dialogs', () => {
    service.open(ContentComponent, { header: 'First' });
    service.open(ContentComponent, { header: 'Second' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[role="dialog"]').length).toBe(2);
  });

  it('should close the dialog when the close button is clicked', () => {
    service.open(ContentComponent, { header: 'Details' });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[aria-label="Close"]').click();
    fixture.detectChanges();

    expect(service.states().length).toBe(0);
  });

  it('should not render a close button when closable is false', () => {
    service.open(ContentComponent, { header: 'Details', closable: false });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-label="Close"]')).toBeNull();
  });

  it('should provide DYNAMIC_DIALOG_DATA and DYNAMIC_DIALOG_REF to the projected content', () => {
    const ref = service.open(ContentComponent, { data: { id: 42 } });
    const state = service.states()[0];
    const injector = fixture.componentInstance.childInjector(state);
    expect(injector.get(DYNAMIC_DIALOG_DATA)).toEqual({ id: 42 });
    expect(injector.get(DYNAMIC_DIALOG_REF)).toBe(ref);
  });

  it('should close the top dialog on Escape when closeOnEscape is not false', () => {
    service.open(ContentComponent, { header: 'Details' });
    fixture.detectChanges();

    fixture.componentInstance.onEscape();

    expect(service.states().length).toBe(0);
  });

  it('should delegate scroll locking to OverlayStackService while any modal dialog is open', () => {
    service.open(ContentComponent);
    fixture.detectChanges();
    expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);
    expect(overlayStack.unlockScroll).not.toHaveBeenCalled();

    service.closeTop();
    fixture.detectChanges();
    expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
  });

  it('should assign each opened dialog a zIndex from the overlay stack', () => {
    service.open(ContentComponent, { header: 'First' });
    service.open(ContentComponent, { header: 'Second' });
    fixture.detectChanges();

    expect(overlayStack.open).toHaveBeenCalledTimes(2);
    expect(service.states()[0].zIndex).toBe(1000);
  });
});
