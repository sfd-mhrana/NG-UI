import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastComponent } from './toast.component';
import { MessageService } from '../../services/message.service';

describe('ToastComponent', () => {
    let fixture: ComponentFixture<ToastComponent>;
    let component: ToastComponent;
    let messageService: MessageService;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ToastComponent] });
        fixture = TestBed.createComponent(ToastComponent);
        component = fixture.componentInstance;
        messageService = TestBed.inject(MessageService);
        fixture.detectChanges();
    });

    it('should create with no visible messages initially', () => {
        expect(component.visibleMessages()).toEqual([]);
    });

    it('should display a message added via MessageService', () => {
        messageService.add({ severity: 'success', summary: 'Saved', sticky: true });
        fixture.detectChanges();
        expect(component.visibleMessages().length).toBe(1);
        expect(fixture.nativeElement.textContent).toContain('Saved');
    });

    it('should render HTML markup in summary and detail, such as <strong>, instead of escaping it', () => {
        messageService.add({ severity: 'success', summary: 'Saved <strong>2027</strong>', detail: 'The <strong>year</strong> is now current', sticky: true });
        fixture.detectChanges();

        const summaryEl: HTMLElement = fixture.nativeElement.querySelector('.font-semibold');
        const detailEl: HTMLElement = fixture.nativeElement.querySelector('.opacity-75');
        expect(summaryEl.querySelector('strong')?.textContent).toBe('2027');
        expect(detailEl.querySelector('strong')?.textContent).toBe('year');
    });

    it('should only show messages matching the toast key', () => {
        fixture.componentRef.setInput('key', 'custom');
        fixture.detectChanges();
        messageService.add({ severity: 'info', summary: 'No key' });
        messageService.add({ severity: 'info', summary: 'With key', key: 'custom' });
        fixture.detectChanges();
        expect(component.visibleMessages().length).toBe(1);
        expect(component.visibleMessages()[0].summary).toBe('With key');
    });

    it('should dismiss a message and emit onClose, removing it after the leave animation', () => {
        messageService.add({ severity: 'info', summary: 'Bye', sticky: true });
        fixture.detectChanges();

        const closed: unknown[] = [];
        component.onClose.subscribe((m) => closed.push(m));

        // Install the fake clock before the click, since dismiss() schedules a
        // real setTimeout immediately — installing afterward can't retroactively
        // capture a timer already scheduled on the real clock.
        vi.useFakeTimers();
        try {
            const el: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
            el.click();
            fixture.detectChanges();
            vi.advanceTimersByTime(250);
        }
        finally {
            vi.useRealTimers();
        }
        fixture.detectChanges();

        expect(closed.length).toBe(1);
        expect(component.visibleMessages().length).toBe(0);
    });

    it('should freeze a hovered toast in place even after the service removes it', () => {
        messageService.add({ severity: 'warn', summary: 'Hover me', life: 100 });
        fixture.detectChanges();
        const id = messageService.messages()[0].id;

        component.onMouseEnter(id);
        messageService.remove(id);
        fixture.detectChanges();

        expect(component.visibleMessages().length).toBe(1);
    });

    it('should map severities to icon names', () => {
        expect(component.iconName('success')).toBe('check-circle');
        expect(component.iconName('error')).toBe('x-circle');
        expect(component.iconName('warn')).toBe('alert-triangle');
    });

    it('should compute hostClass position classes based on the position input', () => {
        fixture.componentRef.setInput('position', 'bottom-left');
        fixture.detectChanges();
        expect(component.hostClass()).toContain('bottom-5');
        expect(component.hostClass()).toContain('left-5');
    });
});
