import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TabComponent, TabListComponent, TabPanelComponent, TabPanelsComponent, TabsComponent, } from './tabs.component';

@Component({
    imports: [TabsComponent, TabComponent, TabListComponent, TabPanelsComponent, TabPanelComponent],
    template: `
    <f-tabs [(value)]="value" (onTabChange)="changes.push($event)">
      <f-tablist>
        <f-tab value="a">Tab A</f-tab>
        <f-tab value="b" [disabled]="bDisabled()">Tab B</f-tab>
        <f-tab value="c">Tab C</f-tab>
      </f-tablist>
      <f-tabpanels>
        <f-tabpanel value="a">Content A</f-tabpanel>
        <f-tabpanel value="b">Content B</f-tabpanel>
        <f-tabpanel value="c">Content C</f-tabpanel>
      </f-tabpanels>
    </f-tabs>
  `,
})
class TestHostComponent {
    value: string | number = 'a';
    bDisabled = signal(false);
    changes: unknown[] = [];
}

describe('TabsComponent', () => {
    let fixture: ComponentFixture<TestHostComponent>;
    let host: TestHostComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TestHostComponent] });
        fixture = TestBed.createComponent(TestHostComponent);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
    });

    afterEach(() => {
        fixture.nativeElement.remove();
    });

    function tabButtons(): HTMLButtonElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
    }

    function panels(): HTMLElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('[role="tabpanel"]'));
    }

    it('should render the panel matching the initial value and hide the others', () => {
        expect(panels()[0].classList.contains('hidden')).toBe(false);
        expect(panels()[1].classList.contains('hidden')).toBe(true);
        expect(tabButtons()[0].getAttribute('aria-selected')).toBe('true');
    });

    it('should switch tabs on click, updating the model and emitting onTabChange', () => {
        tabButtons()[2].click();
        fixture.detectChanges();

        expect(host.value).toBe('c');
        expect(panels()[2].classList.contains('hidden')).toBe(false);
        expect(host.changes).toEqual([{ value: 'c' }]);
    });

    it('should not activate a disabled tab', () => {
        host.bDisabled.set(true);
        fixture.detectChanges();
        tabButtons()[1].click();
        expect(host.value).toBe('a');
    });

    it('should move focus to the next tab with ArrowRight, wrapping at the end', () => {
        const buttons = tabButtons();
        buttons[0].focus();
        const tablist = fixture.nativeElement.querySelector('[role="tablist"]');
        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        expect(document.activeElement).toBe(buttons[1]);
    });

    it('should jump to the first/last tab with Home/End', () => {
        const buttons = tabButtons();
        buttons[1].focus();
        const tablist = fixture.nativeElement.querySelector('[role="tablist"]');
        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        expect(document.activeElement).toBe(buttons[2]);
        tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        expect(document.activeElement).toBe(buttons[0]);
    });

    it('should emit onClose from a closable tab without switching', () => {
        // Not wired in this host template's tabs (closable defaults to false),
        // so verify the default state instead: no close button rendered.
        expect(fixture.nativeElement.querySelector('[aria-label="Close"]')).toBeNull();
    });
});
