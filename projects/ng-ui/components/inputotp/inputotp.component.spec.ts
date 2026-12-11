import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputOtpComponent } from './inputotp.component';

describe('InputOtpComponent', () => {
    let fixture: ComponentFixture<InputOtpComponent>;
    let component: InputOtpComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [InputOtpComponent] });
        fixture = TestBed.createComponent(InputOtpComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('length', 4);
        fixture.detectChanges();
    });

    function cells(): HTMLInputElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('input'));
    }

    it('should render one input per configured length', () => {
        expect(cells().length).toBe(4);
    });

    it('should accept a digit, advance focus, and emit onChange with the accumulated value', () => {
        document.body.appendChild(fixture.nativeElement);
        const events: string[] = [];
        component.onChangeEvent.subscribe((e) => events.push(e.value));

        cells()[0].value = '1';
        component.onDigitInput({ target: cells()[0] } as unknown as Event, 0);

        expect(component.digits()[0]).toBe('1');
        expect(events).toEqual(['1']);
        fixture.nativeElement.remove();
    });

    it('should reject non-numeric input when integerOnly is true', () => {
        const input = cells()[0];
        input.value = 'a';
        component.onDigitInput({ target: input } as unknown as Event, 0);
        expect(component.digits()[0]).toBeUndefined();
        expect(input.value).toBe('');
    });

    it('should accept letters when integerOnly is false', () => {
        fixture.componentRef.setInput('integerOnly', false);
        fixture.detectChanges();
        const input = cells()[0];
        input.value = 'a';
        component.onDigitInput({ target: input } as unknown as Event, 0);
        expect(component.digits()[0]).toBe('a');
    });

    it('should clear the previous cell and move focus back on Backspace over an empty cell', () => {
        document.body.appendChild(fixture.nativeElement);
        component.onDigitInput({ target: { value: '1' } } as unknown as Event, 0);
        const event = new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true });

        component.onKeydown(event, 1);

        expect(component.digits()[0]).toBe('');
        expect(event.defaultPrevented).toBe(true);
        fixture.nativeElement.remove();
    });

    it('should populate all digits from a paste event', () => {
        const events: string[] = [];
        component.onChangeEvent.subscribe((e) => events.push(e.value));
        const pasteEvent = {
            preventDefault: () => { },
            clipboardData: { getData: () => '1234' },
        } as unknown as ClipboardEvent;

        component.onPaste(pasteEvent);

        expect(component.digits()).toEqual(['1', '2', '3', '4']);
        expect(events).toEqual(['1234']);
    });

    it('should strip non-numeric characters from pasted text when integerOnly is true', () => {
        const pasteEvent = {
            preventDefault: () => { },
            clipboardData: { getData: () => '12-34' },
        } as unknown as ClipboardEvent;

        component.onPaste(pasteEvent);

        expect(component.digits()).toEqual(['1', '2', '3', '4']);
    });

    it('should implement writeValue for ControlValueAccessor', () => {
        component.writeValue('56');
        expect(component.digits()).toEqual(['5', '6']);
    });

    it('should render password-masked cells when mask is true', () => {
        fixture.componentRef.setInput('mask', true);
        fixture.detectChanges();
        expect(cells()[0].type).toBe('password');
    });
});
