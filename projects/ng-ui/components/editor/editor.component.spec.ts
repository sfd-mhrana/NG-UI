import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditorComponent } from './editor.component';

describe('EditorComponent', () => {
    let fixture: ComponentFixture<EditorComponent>;
    let component: EditorComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [EditorComponent] });
        fixture = TestBed.createComponent(EditorComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    function editable(): HTMLElement {
        return fixture.nativeElement.querySelector('.f-editor-content');
    }

    it('should render the full toolbar by default', () => {
        expect(fixture.nativeElement.querySelectorAll('button[title]').length).toBe(7);
    });

    it('should restrict the toolbar to the given formats', () => {
        fixture.componentRef.setInput('formats', ['bold', 'italic']);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('button[title]').length).toBe(2);
    });

    it('should render sanitized HTML via writeValue', () => {
        component.writeValue('<p>Hello <b>world</b></p>');
        expect(editable().innerHTML).toContain('Hello');
        expect(editable().innerHTML).toContain('<b>world</b>');
    });

    it('should strip script tags when writing an unsafe value', () => {
        component.writeValue('<p>Hi</p><script>alert(1)</script>');
        expect(editable().innerHTML).not.toContain('<script>');
    });

    it('should update text/word counts and notify onChange/onTextChange on input', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const changes: {
            textValue: string;
        }[] = [];
        component.onTextChange.subscribe((e) => changes.push(e));

        editable().textContent = 'Hello world';
        component.onInput();

        expect(component.wordCount()).toBe(2);
        expect(component.characterCount()).toBe('Hello world'.length);
        expect(onChange).toHaveBeenCalled();
        expect(changes[0].textValue).toBe('Hello world');
    });

    it('should disable toolbar buttons and content editing when readonly', () => {
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('button[title]').disabled).toBe(true);
        expect(editable().getAttribute('contenteditable')).toBeNull();
    });

    it('should disable editing via setDisabledState (form control disabled)', () => {
        component.setDisabledState(true);
        fixture.detectChanges();
        expect(component.isReadonly()).toBe(true);
    });

    it('should notify onTouched via registerOnTouched when the editable area blurs', () => {
        const onTouched = vi.fn().mockName('onTouched');
        component.registerOnTouched(onTouched);
        component.onTouched();
        expect(onTouched).toHaveBeenCalled();
    });
});
