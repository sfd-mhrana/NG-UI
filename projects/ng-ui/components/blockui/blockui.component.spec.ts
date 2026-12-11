import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BlockUiComponent } from './blockui.component';

@Component({
    imports: [BlockUiComponent],
    template: `
    <f-blockui [blocked]="blocked">
      <p>content</p>
      <ng-template #content><span class="custom-loader">loading</span></ng-template>
    </f-blockui>
  `,
})
class TestHostComponent {
    blocked = false;
}

describe('BlockUiComponent', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
    });

    function host(): HTMLElement {
        return fixture.nativeElement.querySelector('f-blockui');
    }

    function mask(): HTMLElement {
        return fixture.nativeElement.querySelector('.blockui-mask');
    }

    it('should render projected content regardless of blocked state', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('p').textContent).toBe('content');
    });

    it('should hide the mask and mark aria-busy false when not blocked', () => {
        fixture.detectChanges();
        expect(mask().classList.contains('opacity-0')).toBe(true);
        expect(host().getAttribute('aria-busy')).toBe('false');
    });

    it('should show the mask and mark aria-busy true when blocked', () => {
        fixture.componentInstance.blocked = true;
        fixture.detectChanges();
        expect(mask().classList.contains('opacity-0')).toBe(false);
        expect(host().getAttribute('aria-busy')).toBe('true');
    });

    it('should render the custom content template instead of the default spinner when blocked', () => {
        fixture.componentInstance.blocked = true;
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('.custom-loader')).toBeTruthy();
        expect(mask().querySelector('ui-icon')).toBeNull();
    });
});
