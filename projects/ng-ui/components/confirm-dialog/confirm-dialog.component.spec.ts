import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService } from '../../services/confirmation.service';
import { OverlayStackService } from '../../services/overlay-stack.service';
import { ConfirmDialog } from './confirm-dialog.component';

describe('ConfirmDialog', () => {
    let fixture: ComponentFixture<ConfirmDialog>;
    let confirmationService: ConfirmationService;
    let overlayStack: { open: ReturnType<typeof vi.fn>; lockScroll: ReturnType<typeof vi.fn>; unlockScroll: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        overlayStack = {
            open: vi.fn().mockReturnValue(1000),
            lockScroll: vi.fn(),
            unlockScroll: vi.fn(),
        };
        TestBed.configureTestingModule({
            imports: [ConfirmDialog],
            providers: [{ provide: OverlayStackService, useValue: overlayStack }],
        });
        fixture = TestBed.createComponent(ConfirmDialog);
        confirmationService = TestBed.inject(ConfirmationService);
        fixture.detectChanges();
    });

    it('should not render when there is no active confirmation', () => {
        expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
    });

    it('should render the header and message from the confirmation', () => {
        confirmationService.confirm({ header: 'Delete item', message: 'Are you sure?' });
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('h3').textContent.trim()).toBe('Delete item');
        expect(fixture.nativeElement.querySelector('p').textContent.trim()).toBe('Are you sure?');
    });

    it('should render HTML markup in the message, such as <strong>, instead of escaping it', () => {
        confirmationService.confirm({ header: 'Mark as Current', message: 'Mark <strong>2027</strong> as current?' });
        fixture.detectChanges();

        const messageEl = fixture.nativeElement.querySelector('p');
        expect(messageEl.querySelector('strong').textContent).toBe('2027');
        expect(messageEl.textContent.trim()).toBe('Mark 2027 as current?');
    });

    it('should ignore a confirmation targeted at a specific element (handled by confirmpopup instead)', () => {
        confirmationService.confirm({ message: 'Popup', target: document.createElement('button') });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
    });

    it('should only show a confirmation matching its own key', () => {
        fixture.componentRef.setInput('key', 'delete-user');
        confirmationService.confirm({ message: 'Wrong key', key: 'other' });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
    });

    it('should call accept() and close the confirmation on accept click', () => {
        const accept = vi.fn().mockName('accept');
        confirmationService.confirm({ message: 'Confirm', accept });
        fixture.detectChanges();

        const buttons = fixture.nativeElement.querySelectorAll('f-button');
        buttons[buttons.length - 1].querySelector('button').click();
        fixture.detectChanges();

        expect(accept).toHaveBeenCalled();
        expect(confirmationService.confirmation()).toBeNull();
    });

    it('should call reject() and close the confirmation on reject click', () => {
        const reject = vi.fn().mockName('reject');
        confirmationService.confirm({ message: 'Confirm', reject });
        fixture.detectChanges();

        fixture.nativeElement.querySelector('f-button button').click();
        fixture.detectChanges();

        expect(reject).toHaveBeenCalled();
        expect(confirmationService.confirmation()).toBeNull();
    });

    it('should reject and close on Escape when closeOnEscape is true', () => {
        const reject = vi.fn().mockName('reject');
        confirmationService.confirm({ message: 'Confirm', reject });
        fixture.detectChanges();

        fixture.componentInstance.onEscape();

        expect(reject).toHaveBeenCalled();
        expect(confirmationService.confirmation()).toBeNull();
    });

    it('should not render the reject button when rejectVisible is false', () => {
        confirmationService.confirm({ message: 'Confirm', rejectVisible: false });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('f-button').length).toBe(1);
    });

    it('should set zIndex from the overlay stack when shown and reset to null when hidden', () => {
        expect(fixture.componentInstance.zIndex()).toBeNull();

        confirmationService.confirm({ message: 'Confirm' });
        fixture.detectChanges();

        expect(overlayStack.open).toHaveBeenCalledTimes(1);
        expect(fixture.componentInstance.zIndex()).toBe(1000);

        confirmationService.close();
        fixture.detectChanges();

        expect(fixture.componentInstance.zIndex()).toBeNull();
    });

    it('should lock scroll via the overlay stack when blockScroll is true and unlock on close', () => {
        confirmationService.confirm({ message: 'Confirm' });
        fixture.detectChanges();

        expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();

        confirmationService.close();
        fixture.detectChanges();

        expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
    });

    it('should not lock scroll when blockScroll is false', () => {
        fixture.componentRef.setInput('blockScroll', false);
        confirmationService.confirm({ message: 'Confirm' });
        fixture.detectChanges();

        expect(overlayStack.lockScroll).not.toHaveBeenCalled();
    });

    it('should unlock scroll exactly once via DestroyRef cleanup if destroyed while still locked', () => {
        confirmationService.confirm({ message: 'Confirm' });
        fixture.detectChanges();
        expect(overlayStack.lockScroll).toHaveBeenCalledTimes(1);
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();

        fixture.destroy();

        expect(overlayStack.unlockScroll).toHaveBeenCalledTimes(1);
    });

    it('should not call unlockScroll on destroy if it was never locked', () => {
        fixture.destroy();
        expect(overlayStack.unlockScroll).not.toHaveBeenCalled();
    });
});
