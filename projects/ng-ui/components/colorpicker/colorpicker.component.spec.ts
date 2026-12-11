import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ColorPickerComponent } from './colorpicker.component';

describe('ColorPickerComponent', () => {
    let fixture: ComponentFixture<ColorPickerComponent>;
    let component: ColorPickerComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [ColorPickerComponent] });
        fixture = TestBed.createComponent(ColorPickerComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should default to black', () => {
        expect(component.value()).toBe('#000000');
    });

    it('should toggle the panel open and closed via the trigger button', () => {
        fixture.nativeElement.querySelector('button').click();
        fixture.detectChanges();
        expect(component.open()).toBe(true);

        fixture.nativeElement.querySelector('button').click();
        expect(component.open()).toBe(false);
    });

    it('should not toggle when disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('button').click();
        expect(component.open()).toBe(false);
    });

    it('should select a preset color, format it, and close the panel', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        fixture.componentRef.setInput('format', 'hex');
        fixture.detectChanges();

        component.selectPreset('#22C55E');

        expect(component.value()).toBe('#22C55E');
        expect(onChange).toHaveBeenCalledWith('#22C55E');
        expect(component.open()).toBe(false);
    });

    it('should accept a valid 6-digit hex input and reject invalid input', () => {
        component.onHexInput('#ABCDEF');
        expect(component.value()).toBe('#ABCDEF');

        component.onHexInput('#zz');
        expect(component.value()).toBe('#ABCDEF');
    });

    it('should format the emitted value as rgb when format is rgb', () => {
        const emitted: {
            value: string;
        }[] = [];
        component.onChange.subscribe((e) => emitted.push(e));
        fixture.componentRef.setInput('format', 'rgb');
        fixture.detectChanges();

        component.onNativeChange('#ff0000');

        expect(emitted).toEqual([{ value: 'rgb(255, 0, 0)' }]);
    });

    it('should parse an rgb() string via writeValue into its hex equivalent', () => {
        component.writeValue('rgb(255, 0, 0)');
        expect(component.value()).toBe('#FF0000');
    });

    it('should emit onShow and onHide as the panel opens and closes', () => {
        const shows: void[] = [];
        const hides: void[] = [];
        component.onShow.subscribe(() => shows.push(undefined));
        component.onHide.subscribe(() => hides.push(undefined));

        component.togglePanel(new Event('click'));
        fixture.detectChanges();
        expect(shows.length).toBe(1);

        component.togglePanel(new Event('click'));
        fixture.detectChanges();
        expect(hides.length).toBe(1);
    });

    it('should close the panel on Escape from the trigger', () => {
        component.togglePanel(new Event('click'));
        fixture.detectChanges();
        component.onTriggerKeydown(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(component.open()).toBe(false);
    });
});
