import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService } from '../../services/confirmation.service';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { ConfirmPopupComponent } from './confirmpopup.component';

describe('ConfirmPopupComponent', () => {
    let fixture: ComponentFixture<ConfirmPopupComponent>;
    let confirmationService: ConfirmationService;
    let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        overlayStack = {
            open: vi.fn().mockReturnValue(1000),
            lockScroll: vi.fn(),
            unlockScroll: vi.fn(),
        };
        TestBed.configureTestingModule({
            imports: [ConfirmPopupComponent],
            providers: [{ provide: OverlayStackService, useValue: overlayStack }],
        });
        fixture = TestBed.createComponent(ConfirmPopupComponent);
        confirmationService = TestBed.inject(ConfirmationService);
        fixture.detectChanges();
    });

    function targetButton(): HTMLButtonElement {
        const el = document.createElement('button');
        document.body.appendChild(el);
        return el;
    }

    it('should not render without a target', () => {
        confirmationService.confirm({ message: 'No target' });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
    });

    it('should render when the confirmation has a target element', () => {
        const target = targetButton();
        confirmationService.confirm({ message: 'Sure?', target });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeTruthy();
        target.remove();
    });

    it('should render HTML markup in the message, such as <strong>, instead of escaping it', () => {
        const target = targetButton();
        confirmationService.confirm({ message: 'Delete <strong>Grade 5</strong>?', target });
        fixture.detectChanges();

        const messageEl = fixture.nativeElement.querySelector('p');
        expect(messageEl.querySelector('strong').textContent).toBe('Grade 5');
        expect(messageEl.textContent.trim()).toBe('Delete Grade 5?');
        target.remove();
    });

    it('should accept and close on accept click', () => {
        const accept = vi.fn().mockName('accept');
        const target = targetButton();
        confirmationService.confirm({ message: 'Sure?', target, accept });
        fixture.detectChanges();

        fixture.nativeElement.querySelectorAll('f-button')[1].querySelector('button').click();
        fixture.detectChanges();

        expect(accept).toHaveBeenCalled();
        expect(confirmationService.confirmation()).toBeNull();
        target.remove();
    });

    it('should close when clicking outside the target while dismissable', () => {
        const target = targetButton();
        confirmationService.confirm({ message: 'Sure?', target });
        fixture.detectChanges();

        fixture.componentInstance.onDocumentClick(new MouseEvent('click', { bubbles: true }));

        expect(confirmationService.confirmation()).toBeNull();
        target.remove();
    });

    it('should not close on outside click when dismissable is false', () => {
        const target = targetButton();
        confirmationService.confirm({ message: 'Sure?', target, });
        fixture.componentRef.setInput('dismissable', false);
        fixture.detectChanges();

        fixture.componentInstance.onDocumentClick(new MouseEvent('click'));

        expect(confirmationService.confirmation()).not.toBeNull();
        target.remove();
    });

    it('should reject and close on Escape', () => {
        const reject = vi.fn().mockName('reject');
        const target = targetButton();
        confirmationService.confirm({ message: 'Sure?', target, reject });
        fixture.detectChanges();

        fixture.componentInstance.onEscape();

        expect(reject).toHaveBeenCalled();
        expect(confirmationService.confirmation()).toBeNull();
        target.remove();
    });

    it('should set zIndex from the overlay stack when shown and reset to null when hidden', () => {
        const target = targetButton();
        expect(fixture.componentInstance.zIndex()).toBeNull();

        confirmationService.confirm({ message: 'Sure?', target });
        fixture.detectChanges();

        expect(overlayStack.open).toHaveBeenCalledTimes(1);
        expect(fixture.componentInstance.zIndex()).toBe(1000);

        confirmationService.close();
        fixture.detectChanges();

        expect(fixture.componentInstance.zIndex()).toBeNull();
        target.remove();
    });

    it('should never lock or unlock scroll — a popup must not block scroll', () => {
        const target = targetButton();
        confirmationService.confirm({ message: 'Sure?', target });
        fixture.detectChanges();

        confirmationService.close();
        fixture.detectChanges();
        fixture.destroy();

        expect(overlayStack.lockScroll).not.toHaveBeenCalled();
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();
        target.remove();
    });
});
