import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputPasswordDirective } from './input-password.directive';

@Component({
    imports: [InputPasswordDirective],
    template: `<input fInputPassword #pwd="fInputPassword" [mask]="mask" [toggleMask]="toggleMask" />`,
})
class TestHostComponent {
    mask = true;
    toggleMask = false;
}

describe('InputPasswordDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    it('should mask the input by default', () => {
        fixture.detectChanges();
        expect(input().type).toBe('password');
    });

    it('should render as text when mask is false', () => {
        fixture.componentInstance.mask = false;
        fixture.detectChanges();
        expect(input().type).toBe('text');
    });

    it('should toggle between masked and visible when toggleMask is enabled', () => {
        fixture.componentInstance.toggleMask = true;
        fixture.detectChanges();
        expect(input().type).toBe('password');

        const directiveDebug = fixture.debugElement.query((n) => n.name === 'input');
        const directive: InputPasswordDirective = directiveDebug.injector.get(InputPasswordDirective);

        directive.toggle();
        fixture.detectChanges();
        expect(input().type).toBe('text');
        expect(directive.visible()).toBe(true);

        directive.hide();
        fixture.detectChanges();
        expect(input().type).toBe('password');
    });
});
