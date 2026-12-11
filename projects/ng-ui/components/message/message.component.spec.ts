import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MessageComponent } from './message.component';

describe('MessageComponent', () => {
    let fixture: ComponentFixture<MessageComponent>;
    let component: MessageComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [MessageComponent] });
        fixture = TestBed.createComponent(MessageComponent);
        component = fixture.componentInstance;
    });

    it('should render the text', () => {
        fixture.componentRef.setInput('text', 'Saved successfully');
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('span').textContent).toBe('Saved successfully');
    });

    it('should render HTML markup in the text, such as <strong>, instead of escaping it', () => {
        fixture.componentRef.setInput('text', 'Saved <strong>successfully</strong>');
        fixture.detectChanges();
        const span = fixture.nativeElement.querySelector('span');
        expect(span.querySelector('strong').textContent).toBe('successfully');
        expect(span.textContent).toBe('Saved successfully');
    });

    it('should apply the message typography to the content area so projected content matches the text input', () => {
        fixture.componentRef.setInput('text', 'Saved');
        fixture.detectChanges();
        const content = fixture.nativeElement.querySelector('span').parentElement as HTMLElement;
        expect(content.classList).toContain('text-sm');
        expect(content.classList).toContain('leading-snug');
    });

    it('should default to the info icon and styling', () => {
        fixture.detectChanges();
        expect(component.iconName()).toBe('info');
        expect(component.classes()).toContain('bg-sky-50');
    });

    it('should map severity to its icon and color', () => {
        fixture.componentRef.setInput('severity', 'error');
        fixture.detectChanges();
        expect(component.iconName()).toBe('x-circle');
        expect(component.classes()).toContain('bg-red-50');
    });

    it('should use an explicit icon override regardless of severity', () => {
        fixture.componentRef.setInput('icon', 'star');
        fixture.detectChanges();
        expect(component.iconName()).toBe('star');
    });

    it('should hide itself and emit onClose when the close button is clicked', () => {
        fixture.componentRef.setInput('closable', true);
        fixture.detectChanges();
        const closed: void[] = [];
        component.onClose.subscribe(() => closed.push(undefined));

        fixture.nativeElement.querySelector('[aria-label="Close"]').click();
        fixture.detectChanges();

        expect(component.visible()).toBe(false);
        expect(closed.length).toBe(1);
        expect(fixture.nativeElement.style.display).toBe('none');
    });

    it('should not render a close button by default', () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[aria-label="Close"]')).toBeNull();
    });
});
