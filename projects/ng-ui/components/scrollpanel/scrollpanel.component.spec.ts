import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScrollPanelComponent } from './scrollpanel.component';

@Component({
    imports: [ScrollPanelComponent],
    template: `
    <f-scrollpanel maxHeight="100px">
      <div style="height: 500px; width: 500px;"></div>
    </f-scrollpanel>
  `,
})
class TestHostComponent {
}

describe('ScrollPanelComponent', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
        // This project's Karma run doesn't load the app's Tailwind stylesheet, so
        // the template's `overflow-auto` utility class has no effect here; force
        // the real CSS property so the content div actually becomes scrollable.
        content().style.overflow = 'auto';
        // jsdom has no layout engine — scrollHeight/clientHeight are always 0 — so
        // stub realistic dimensions matching the 500px inner div / 100px maxHeight
        // the template above declares, restoring the overflow this test relies on.
        Object.defineProperty(content(), 'scrollHeight', { configurable: true, value: 500 });
        Object.defineProperty(content(), 'clientHeight', { configurable: true, value: 100 });
        Object.defineProperty(content(), 'scrollWidth', { configurable: true, value: 500 });
        Object.defineProperty(content(), 'clientWidth', { configurable: true, value: 100 });
        // ngAfterViewInit already measured (as all-zero) before the stubs above
        // were applied; force a fresh measurement now that they're in place.
        panel().updateBars();
    });

    afterEach(() => {
        fixture.nativeElement.remove();
    });

    function panel(): ScrollPanelComponent {
        return fixture.debugElement.query((n) => n.componentInstance instanceof ScrollPanelComponent).componentInstance;
    }

    function content(): HTMLElement {
        return fixture.nativeElement.querySelector('.f-scrollpanel-content');
    }

    it('should show the vertical scrollbar when content overflows', () => {
        expect(panel().yBarHidden()).toBe(false);
    });

    it('should emit onScroll and update scroll percentages when the content scrolls', () => {
        const events: unknown[] = [];
        panel().onScroll.subscribe((e) => events.push(e));

        content().scrollTop = 50;
        content().dispatchEvent(new Event('scroll'));

        expect(events.length).toBe(1);
        expect(panel().scrollTopPercent()).toBeGreaterThan(0);
    });

    it('should scroll the content programmatically via scrollTop()/scrollLeft()', () => {
        panel().scrollTop(100);
        expect(content().scrollTop).toBeGreaterThan(0);
    });

    it('should step scroll via ArrowDown/ArrowUp on the vertical scrollbar', () => {
        const before = content().scrollTop;
        panel().onBarKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }), 'y');
        expect(content().scrollTop).toBeGreaterThan(before);
    });

    it('should emit onScrollYChange when scrollTop changes', () => {
        const values: number[] = [];
        panel().onScrollYChange.subscribe((v) => values.push(v));
        content().scrollTop = 20;
        content().dispatchEvent(new Event('scroll'));
        expect(values).toEqual([20]);
    });
});
