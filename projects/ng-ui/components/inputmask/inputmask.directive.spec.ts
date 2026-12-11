import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputMaskDirective } from './inputmask.directive';

@Component({
    imports: [InputMaskDirective],
    template: `<input [fInputMask]="mask" [unmask]="unmask" [autoClear]="autoClear" />`,
})
class TestHostComponent {
    mask = '999-999';
    unmask = false;
    autoClear = true;
}

describe('InputMaskDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    function type(value: string): void {
        input().value = value;
        input().dispatchEvent(new Event('input'));
    }

    it('should format digits according to the mask, padding remaining slots', () => {
        type('123');
        expect(input().value).toBe('123-___');
    });

    it('should fill in a complete mask and emit onComplete', () => {
        const completed: void[] = [];
        fixture.componentInstance;
        const directive = fixture.debugElement.query((n) => n.name === 'input').injector.get(InputMaskDirective);
        directive.onComplete.subscribe(() => completed.push(undefined));

        type('123456');

        expect(input().value).toBe('123-456');
        expect(completed.length).toBe(1);
    });

    it('should ignore characters that do not match the mask token pattern', () => {
        type('12a456');
        expect(input().value).toBe('124-56_');
    });

    it('should notify the ControlValueAccessor with the masked value by default', () => {
        const directive = fixture.debugElement.query((n) => n.name === 'input').injector.get(InputMaskDirective);
        const onChange = vi.fn().mockName('onChange');
        directive.registerOnChange(onChange);

        type('123456');

        expect(onChange).toHaveBeenCalledWith('123-456');
    });

    it('should notify with the unmasked value when unmask is true', () => {
        // Fresh fixture with unmask set before the first detectChanges(), since a
        // directive input only reliably re-reads a rebound host field on the
        // fixture's first change-detection pass.
        const unmaskFixture = TestBed.createComponent(TestHostComponent);
        unmaskFixture.componentInstance.unmask = true;
        unmaskFixture.detectChanges();
        const input = (): HTMLInputElement => unmaskFixture.nativeElement.querySelector('input');
        const directive = unmaskFixture.debugElement.query((n) => n.name === 'input').injector.get(InputMaskDirective);
        const onChange = vi.fn().mockName('onChange');
        directive.registerOnChange(onChange);

        input().value = '123456';
        input().dispatchEvent(new Event('input'));

        expect(onChange).toHaveBeenCalledWith('123456');
    });

    it('should clear an incomplete value on blur when autoClear is true', () => {
        type('123');
        input().dispatchEvent(new Event('blur'));
        expect(input().value).toBe('');
    });

    it('should keep an incomplete value on blur when autoClear is false', () => {
        const noClearFixture = TestBed.createComponent(TestHostComponent);
        noClearFixture.componentInstance.autoClear = false;
        noClearFixture.detectChanges();
        const input = (): HTMLInputElement => noClearFixture.nativeElement.querySelector('input');

        input().value = '123';
        input().dispatchEvent(new Event('input'));
        input().dispatchEvent(new Event('blur'));

        expect(input().value).toBe('123-___');
    });

    it('should format an initial value via writeValue', () => {
        const directive = fixture.debugElement.query((n) => n.name === 'input').injector.get(InputMaskDirective);
        directive.writeValue('789012');
        expect(input().value).toBe('789-012');
    });
});
