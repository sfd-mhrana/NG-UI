import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StyleClassDirective } from './styleclass.directive';

@Component({
    imports: [StyleClassDirective],
    template: `
    <button
      fStyleClass="@next"
      enterFromClass="hidden"
      enterToClass="block"
      leaveToClass="hidden"
      [toggleClass]="toggleClass"
    >
      Toggle
    </button>
    <div class="hidden">Panel</div>
  `,
})
class TestHostComponent {
    toggleClass = '';
}

describe('StyleClassDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        fixture.detectChanges();
    });

    function button(): HTMLElement {
        return fixture.nativeElement.querySelector('button');
    }

    function panel(): HTMLElement {
        return fixture.nativeElement.querySelector('div');
    }

    it('should show the target (@next) by swapping enterFrom/enterTo classes on click', () => {
        button().click();
        expect(panel().classList.contains('hidden')).toBe(false);
        expect(panel().classList.contains('block')).toBe(true);
    });

    it('should hide the target again on a second click', () => {
        button().click();
        button().click();
        expect(panel().classList.contains('hidden')).toBe(true);
    });

    it('should just toggle a class list when toggleClass is set, ignoring enter/leave', () => {
        // Fresh fixture with toggleClass set before the first detectChanges():
        // a directive input rebound via a wrapping host's own field only
        // reliably re-reads on that fixture's first change-detection pass.
        const toggleFixture = TestBed.createComponent(TestHostComponent);
        toggleFixture.componentInstance.toggleClass = 'open';
        toggleFixture.detectChanges();
        const btn: HTMLElement = toggleFixture.nativeElement.querySelector('button');
        const div: HTMLElement = toggleFixture.nativeElement.querySelector('div');

        btn.click();
        expect(div.classList.contains('open')).toBe(true);
        btn.click();
        expect(div.classList.contains('open')).toBe(false);
    });
});

@Component({
    imports: [StyleClassDirective],
    template: `<div fStyleClass="@self" enterFromClass="hidden" enterToClass="block" class="hidden">Self</div>`,
})
class SelfTargetHost {
}

describe('StyleClassDirective with @self target', () => {
    it('should toggle its own classes when the target is @self', () => {
        TestBed.configureTestingModule({ imports: [SelfTargetHost] });
        const fixture = TestBed.createComponent(SelfTargetHost);
        fixture.detectChanges();
        const el: HTMLElement = fixture.nativeElement.querySelector('div');
        el.click();
        expect(el.classList.contains('block')).toBe(true);
    });
});
