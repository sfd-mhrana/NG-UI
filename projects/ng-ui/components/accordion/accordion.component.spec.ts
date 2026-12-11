import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AccordionComponent, AccordionContentComponent, AccordionHeaderComponent, AccordionPanelComponent, } from './accordion.component';

@Component({
    imports: [AccordionComponent, AccordionHeaderComponent, AccordionPanelComponent, AccordionContentComponent],
    template: `
    <f-accordion [multiple]="multiple()" [(value)]="value" styleClass="extra-cls" [style]="rootStyle()"
      (onOpen)="opened.push($event)" (onClose)="closed.push($event)"
      (onTabChange)="tabChanged.push($event)" (onTabClose)="tabClosed.push($event)">
      <f-accordion-panel value="a">
        <f-accordion-header (click)="headerClicks = headerClicks + 1">A</f-accordion-header>
        <f-accordion-content>Content A <input id="inner" /></f-accordion-content>
      </f-accordion-panel>
      <f-accordion-panel value="b" [disabled]="bDisabled()">
        <f-accordion-header>B</f-accordion-header>
        <f-accordion-content>Content B</f-accordion-content>
      </f-accordion-panel>
      <f-accordion-panel [value]="0">
        <f-accordion-header>Zero</f-accordion-header>
        <f-accordion-content>Content Zero</f-accordion-content>
      </f-accordion-panel>
    </f-accordion>
  `,
})
class TestHostComponent {
    multiple = signal(false);
    bDisabled = signal(false);
    rootStyle = signal<Record<string, string> | null>(null);
    value = signal<string | number | (string | number)[] | null>(null);
    opened: unknown[] = [];
    closed: unknown[] = [];
    tabChanged: unknown[] = [];
    tabClosed: unknown[] = [];
    headerClicks = 0;
}

describe('AccordionComponent', () => {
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

    function headerButtons(): HTMLButtonElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('f-accordion-header button'));
    }

    function contents(): HTMLElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('f-accordion-content'));
    }

    function accordion(): AccordionComponent {
        return fixture.debugElement.query(By.directive(AccordionComponent)).componentInstance;
    }

    function key(k: string): KeyboardEvent {
        const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
        (document.activeElement ?? document.body).dispatchEvent(event);
        return event;
    }

    async function setValue(v: string | number | (string | number)[] | null): Promise<void> {
        host.value.set(v);
        await fixture.whenStable();
        fixture.detectChanges();
    }

    it('should open a panel on header click and emit onOpen', () => {
        headerButtons()[0].click();
        fixture.detectChanges();
        expect(host.value()).toBe('a');
        expect(host.opened).toEqual([{ value: 'a' }]);
        expect(host.tabChanged).toEqual([{ value: 'a' }]);
        expect(host.closed).toEqual([]);
    });

    it('should close an open panel on repeated click in single mode and emit onClose', () => {
        headerButtons()[0].click();
        fixture.detectChanges();
        headerButtons()[0].click();
        fixture.detectChanges();
        expect(host.value()).toBeNull();
        expect(host.closed).toEqual([{ value: 'a' }]);
        expect(host.tabClosed).toEqual([{ value: 'a' }]);
    });

    it('should only allow one open panel at a time when multiple is false', () => {
        headerButtons()[0].click();
        fixture.detectChanges();
        headerButtons()[1].click();
        fixture.detectChanges();
        expect(host.value()).toBe('b');
        expect(contents()[0].getAttribute('aria-hidden')).toBe('true');
        expect(contents()[1].getAttribute('aria-hidden')).toBe('false');
    });

    it('should allow multiple open panels when multiple is true', () => {
        host.multiple.set(true);
        fixture.detectChanges();
        headerButtons()[0].click();
        fixture.detectChanges();
        headerButtons()[1].click();
        fixture.detectChanges();
        expect(host.value()).toEqual(['a', 'b']);
    });

    it('should close one panel in multiple mode without touching the others', async () => {
        host.multiple.set(true);
        await setValue(['a', 'b']);
        headerButtons()[0].click();
        fixture.detectChanges();
        expect(host.value()).toEqual(['b']);
        expect(host.closed).toEqual([{ value: 'a' }]);
    });

    it('should promote a scalar value to an array when toggling in multiple mode', async () => {
        host.multiple.set(true);
        await setValue('a');
        headerButtons()[1].click();
        fixture.detectChanges();
        expect(host.value()).toEqual(['a', 'b']);
    });

    it('should close an open panel in single mode even when the value is still an array', async () => {
        await setValue(['a']);
        expect(headerButtons()[0].getAttribute('aria-expanded')).toBe('true');
        headerButtons()[0].click();
        fixture.detectChanges();
        expect(host.value()).toBeNull();
        expect(host.closed).toEqual([{ value: 'a' }]);
        expect(host.opened).toEqual([]);
    });

    it('should handle a numeric panel value of 0', () => {
        headerButtons()[2].click();
        fixture.detectChanges();
        expect(host.value()).toBe(0);
        expect(contents()[2].getAttribute('aria-hidden')).toBe('false');
        headerButtons()[2].click();
        fixture.detectChanges();
        expect(host.value()).toBeNull();
    });

    it('should open panels from an externally bound value', async () => {
        await setValue('b');
        expect(headerButtons()[1].getAttribute('aria-expanded')).toBe('true');
        expect(headerButtons()[0].getAttribute('aria-expanded')).toBe('false');
        expect(host.opened).toEqual([]);
    });

    it('should close everything when the value is reset to null', async () => {
        await setValue('a');
        await setValue(null);
        expect(headerButtons().every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);
    });

    it('should ignore an external value that matches no panel', async () => {
        await setValue('zzz');
        expect(headerButtons().every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);
    });

    it('should not toggle a disabled panel', () => {
        host.bDisabled.set(true);
        fixture.detectChanges();
        expect(headerButtons()[1].disabled).toBe(true);
        headerButtons()[1].click();
        fixture.detectChanges();
        expect(host.value()).toBeNull();
        expect(host.opened).toEqual([]);
    });

    it('should not toggle a disabled panel when its context toggle is called directly', () => {
        host.bDisabled.set(true);
        fixture.detectChanges();
        const header = fixture.debugElement.queryAll(By.directive(AccordionHeaderComponent))[1].componentInstance as AccordionHeaderComponent;
        header.panelCtx.toggle();
        fixture.detectChanges();
        expect(host.value()).toBeNull();
    });

    it('should dim the disabled panel host', () => {
        host.bDisabled.set(true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('f-accordion-panel')[1].classList).toContain('opacity-50');
        expect(fixture.nativeElement.querySelectorAll('f-accordion-panel')[0].classList).not.toContain('opacity-50');
    });

    it('should let consumer clicks through on an enabled header host', () => {
        const firstHeader = fixture.nativeElement.querySelector('f-accordion-header') as HTMLElement;
        firstHeader.click();
        expect(host.headerClicks).toBe(1);
    });

    it('should move focus to the next header on ArrowDown', () => {
        const buttons = headerButtons();
        buttons[0].focus();
        expect(document.activeElement, 'precondition: button 0 focused').toBe(buttons[0]);
        accordion().onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(document.activeElement).toBe(buttons[1]);
    });

    it('should wrap ArrowDown from the last header to the first', () => {
        const buttons = headerButtons();
        buttons[2].focus();
        const event = key('ArrowDown');
        expect(document.activeElement).toBe(buttons[0]);
        expect(event.defaultPrevented).toBe(true);
    });

    it('should wrap ArrowUp from the first header to the last', () => {
        const buttons = headerButtons();
        buttons[0].focus();
        key('ArrowUp');
        expect(document.activeElement).toBe(buttons[2]);
    });

    it('should jump to the first and last headers on Home and End', () => {
        const buttons = headerButtons();
        buttons[1].focus();
        key('End');
        expect(document.activeElement).toBe(buttons[2]);
        key('Home');
        expect(document.activeElement).toBe(buttons[0]);
    });

    it('should skip disabled headers during keyboard navigation', () => {
        host.bDisabled.set(true);
        fixture.detectChanges();
        const buttons = headerButtons();
        buttons[0].focus();
        key('ArrowDown');
        expect(document.activeElement).toBe(buttons[2]);
    });

    it('should ignore unrelated keys without preventing default', () => {
        const buttons = headerButtons();
        buttons[0].focus();
        const event = key('a');
        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(buttons[0]);
    });

    it('should not hijack navigation keys typed inside panel content', async () => {
        await setValue('a');
        const input = fixture.nativeElement.querySelector('#inner') as HTMLInputElement;
        input.focus();
        for (const k of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
            const event = key(k);
            expect(event.defaultPrevented, k).toBe(false);
            expect(document.activeElement, k).toBe(input);
        }
    });

    it('should do nothing on keydown when every header is disabled', () => {
        const event = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
        const headers = fixture.debugElement.queryAll(By.directive(AccordionHeaderComponent)).map((d) => d.componentInstance as AccordionHeaderComponent);
        for (const h of headers) vi.spyOn(h, 'disabled').mockReturnValue(true);
        accordion().onKeydown(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it('should render accordion content hidden via aria-hidden when the panel is closed', () => {
        const content = contents()[0];
        expect(content.getAttribute('aria-hidden')).toBe('true');
        headerButtons()[0].click();
        fixture.detectChanges();
        expect(content.getAttribute('aria-hidden')).toBe('false');
    });

    it('should wire header and content together with matching ARIA ids', () => {
        const [button] = headerButtons();
        const [content] = contents();
        expect(button.getAttribute('aria-controls')).toBe(content.id);
        expect(content.getAttribute('aria-labelledby')).toBe(button.id);
        expect(content.getAttribute('role')).toBe('region');
        expect(button.id).toMatch(/^f-accordion-\d+-header-a$/);
        expect(button.getAttribute('type')).toBe('button');
    });

    it('should reflect open state through aria-expanded and grid rows', () => {
        const [button] = headerButtons();
        const grid = contents()[0].querySelector('div') as HTMLElement;
        expect(button.getAttribute('aria-expanded')).toBe('false');
        expect(grid.style.gridTemplateRows).toBe('0fr');
        button.click();
        fixture.detectChanges();
        expect(button.getAttribute('aria-expanded')).toBe('true');
        expect(grid.style.gridTemplateRows).toBe('1fr');
    });

    it('should apply styleClass and style to the root container', () => {
        host.rootStyle.set({ 'max-width': '300px' });
        fixture.detectChanges();
        const root = fixture.nativeElement.querySelector('f-accordion > div') as HTMLElement;
        expect(root.classList).toContain('extra-cls');
        expect(root.style.maxWidth).toBe('300px');
    });

    it('should give two accordions distinct id prefixes', () => {
        const other = TestBed.createComponent(TestHostComponent);
        other.detectChanges();
        const a = headerButtons()[0].id;
        const b = (other.nativeElement.querySelector('f-accordion-header button') as HTMLButtonElement).id;
        expect(a).not.toBe(b);
    });
});

@Component({
    imports: [AccordionPanelComponent, AccordionHeaderComponent, AccordionContentComponent],
    template: `
      <f-accordion-panel value="solo">
        <f-accordion-header>Solo</f-accordion-header>
        <f-accordion-content>Body</f-accordion-content>
      </f-accordion-panel>
    `,
})
class StandalonePanelHostComponent {}

describe('AccordionPanelComponent without an accordion', () => {
    it('should toggle itself locally and use the fallback id prefix', () => {
        TestBed.configureTestingModule({ imports: [StandalonePanelHostComponent] });
        const fixture = TestBed.createComponent(StandalonePanelHostComponent);
        fixture.detectChanges();
        const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
        const content = fixture.nativeElement.querySelector('f-accordion-content') as HTMLElement;
        expect(button.id).toBe('f-accordion-header-solo');
        expect(content.id).toBe('f-accordion-content-solo');
        expect(button.getAttribute('aria-expanded')).toBe('false');
        button.click();
        fixture.detectChanges();
        expect(button.getAttribute('aria-expanded')).toBe('true');
        expect(content.getAttribute('aria-hidden')).toBe('false');
        button.click();
        fixture.detectChanges();
        expect(button.getAttribute('aria-expanded')).toBe('false');
    });
});
