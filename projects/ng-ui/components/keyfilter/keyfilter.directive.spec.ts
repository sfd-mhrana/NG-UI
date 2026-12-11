import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KeyFilterDirective, KeyFilterPreset } from './keyfilter.directive';

@Component({
    imports: [KeyFilterDirective],
    template: `<input [fKeyFilter]="filter" [validateOnPaste]="validateOnPaste" />`,
})
class TestHostComponent {
    filter: KeyFilterPreset | RegExp | null = 'pint';
    validateOnPaste = true;
}

function keypress(key: string): KeyboardEvent {
    return new KeyboardEvent('keypress', { key, cancelable: true });
}

// Each test that needs a non-default `filter` creates its own fixture and
// sets the field before the first detectChanges() call: a directive input
// bound through a wrapping host's own field only reliably re-reads on that
// fixture's first change-detection pass, not on a later one.
function createHost(overrides: Partial<TestHostComponent> = {}): {
    fixture: ComponentFixture<TestHostComponent>;
    input: () => HTMLInputElement;
} {
    const fixture = TestBed.createComponent(TestHostComponent);
    Object.assign(fixture.componentInstance, overrides);
    fixture.detectChanges();
    return { fixture, input: () => fixture.nativeElement.querySelector('input') };
}

describe('KeyFilterDirective', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
    });

    it('should allow digits for the "pint" preset and block letters', () => {
        const { input } = createHost();
        const digit = keypress('5');
        input().dispatchEvent(digit);
        expect(digit.defaultPrevented).toBe(false);

        const letter = keypress('a');
        input().dispatchEvent(letter);
        expect(letter.defaultPrevented).toBe(true);
    });

    it('should allow a minus sign for the "int" preset', () => {
        const { input } = createHost({ filter: 'int' });
        const dash = keypress('-');
        input().dispatchEvent(dash);
        expect(dash.defaultPrevented).toBe(false);
    });

    it('should accept a custom RegExp filter', () => {
        const { input } = createHost({ filter: /[a-f]/ });
        const ok = keypress('c');
        input().dispatchEvent(ok);
        expect(ok.defaultPrevented).toBe(false);

        const bad = keypress('z');
        input().dispatchEvent(bad);
        expect(bad.defaultPrevented).toBe(true);
    });

    it('should not filter multi-character keys like Backspace', () => {
        const { input } = createHost();
        const event = keypress('Backspace');
        input().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it('should not block keys when there is no filter', () => {
        const { input } = createHost({ filter: null });
        const event = keypress('a');
        input().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it('should block a paste containing characters the filter rejects', () => {
        const { input } = createHost();
        const event = new ClipboardEvent('paste', { cancelable: true });
        Object.defineProperty(event, 'clipboardData', { value: { getData: () => '12a3' } });
        input().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });

    it('should allow a valid paste', () => {
        const { input } = createHost();
        const event = new ClipboardEvent('paste', { cancelable: true });
        Object.defineProperty(event, 'clipboardData', { value: { getData: () => '123' } });
        input().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });
});
