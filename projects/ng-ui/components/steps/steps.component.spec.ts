import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StepsComponent } from './steps.component';
import { MenuItem } from '../../interfaces/menu-item';

describe('StepsComponent', () => {
    let fixture: ComponentFixture<StepsComponent>;
    let component: StepsComponent;

    const model: MenuItem[] = [{ label: 'Details' }, { label: 'Payment' }, { label: 'Confirm' }];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [StepsComponent] });
        fixture = TestBed.createComponent(StepsComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('model', model);
        fixture.detectChanges();
    });

    it('should render one tab per step with the active one marked selected', () => {
        const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
        expect(tabs.length).toBe(3);
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    });

    it('should activate a step on click and emit onChange', () => {
        const events: number[] = [];
        component.onChange.subscribe((i) => events.push(i));
        const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
        tabs[2].click();
        expect(component.activeIndex()).toBe(2);
        expect(events).toEqual([2]);
    });

    it('should disable steps ahead of the active one in linear mode', () => {
        fixture.componentRef.setInput('linear', true);
        fixture.detectChanges();
        expect(component.isStepDisabled(model[1], 1)).toBe(true);
        expect(component.isStepDisabled(model[0], 0)).toBe(false);
    });

    it('should treat all steps as disabled when readonly', () => {
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        expect(component.isStepDisabled(model[0], 0)).toBe(true);
    });

    it('should not activate a disabled step on click', () => {
        fixture.componentRef.setInput('linear', true);
        fixture.detectChanges();
        component.onStepClick(new Event('click'), 2, model[2]);
        expect(component.activeIndex()).toBe(0);
    });

    it('should navigate focus with ArrowRight in horizontal orientation', () => {
        document.body.appendChild(fixture.nativeElement);
        const buttons: HTMLButtonElement[] = fixture.nativeElement.querySelectorAll('[role="tab"]');
        buttons[0].focus();
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }), 0);
        expect(document.activeElement).toBe(buttons[1]);
        fixture.nativeElement.remove();
    });

    it('should use ArrowDown/ArrowUp for vertical orientation', () => {
        fixture.componentRef.setInput('orientation', 'vertical');
        fixture.detectChanges();
        document.body.appendChild(fixture.nativeElement);
        const buttons: HTMLButtonElement[] = fixture.nativeElement.querySelectorAll('[role="tab"]');
        buttons[0].focus();
        component.onKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }), 0);
        expect(document.activeElement).toBe(buttons[1]);
        fixture.nativeElement.remove();
    });

    describe('horizontal layout', () => {
        it('should let step labels wrap instead of overflowing the container', () => {
            const labels: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tablist"] span'));
            expect(labels.length).toBe(3);
            for (const label of labels) {
                expect(label.classList).not.toContain('whitespace-nowrap');
                expect(label.classList).toContain('break-words');
                expect(label.classList).toContain('max-w-[120px]');
            }
        });

        it('should anchor the connector line to the circle centre regardless of label height', () => {
            const tablist: HTMLElement = fixture.nativeElement.querySelector('[role="tablist"]');
            const connectors = tablist.querySelectorAll('.h-\\[1\\.5px\\]');
            expect(connectors.length).toBe(model.length - 1);
            for (const connector of Array.from(connectors)) {
                expect(connector.classList).toContain('mt-[15px]');
                expect(connector.classList).not.toContain('-mt-4');
                expect(connector.parentElement?.classList).toContain('items-start');
            }
        });

        it('should not render a connector after the last step', () => {
            const items = fixture.nativeElement.querySelectorAll('[role="tablist"] > div');
            expect(items[items.length - 1].querySelector('.h-\\[1\\.5px\\]')).toBeNull();
        });

        it('should render a long label in full so it can wrap', () => {
            fixture.componentRef.setInput('model', [{ label: 'Admission Session' }, { label: 'Guardian & Previous School' }]);
            fixture.detectChanges();
            const labels: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('[role="tablist"] span'));
            expect(labels[1].textContent?.trim()).toBe('Guardian & Previous School');
        });
    });
});
