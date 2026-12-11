import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CascadeSelectComponent } from './cascadeselect.component';

interface Opt {
    label: string;
    value: string;
    children?: Opt[];
    [key: string]: unknown;
}

const OPTIONS: Opt[] = [
    {
        label: 'USA',
        value: 'us',
        children: [
            { label: 'California', value: 'ca', children: [{ label: 'Los Angeles', value: 'la' }] },
            { label: 'Texas', value: 'tx', children: [{ label: 'Houston', value: 'houston' }] },
        ],
    },
    { label: 'Canada', value: 'ca-country', children: [{ label: 'Ontario', value: 'on' }] },
];

describe('CascadeSelectComponent', () => {
    let fixture: ComponentFixture<CascadeSelectComponent>;
    let component: CascadeSelectComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [CascadeSelectComponent] });
        fixture = TestBed.createComponent(CascadeSelectComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('options', OPTIONS);
        fixture.detectChanges();
    });

    it('should open the panel via the trigger button and close on outside click', () => {
        fixture.nativeElement.querySelector('button').click();
        fixture.detectChanges();
        expect(component.open()).toBe(true);

        component.onDocumentClick(new MouseEvent('click'));
        expect(component.open()).toBe(false);
    });

    it('should drill into a group without selecting when the option has children', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.toggleOpen();

        component.onOptionClick(OPTIONS[0], 0);

        expect(onChange).not.toHaveBeenCalled();
        expect(component.levels().length).toBe(2);
        expect(component.levels()[1]).toBe(OPTIONS[0].children!);
    });

    it('should select a leaf option, format the path, and close the panel', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.toggleOpen();

        component.onOptionClick(OPTIONS[0], 0);
        component.onOptionClick(OPTIONS[0].children![0], 1);
        component.onOptionClick(OPTIONS[0].children![0].children![0], 2);

        expect(onChange).toHaveBeenCalledWith('la');
        expect(component.selectedPath()).toEqual(['USA', 'California', 'Los Angeles']);
        expect(component.open()).toBe(false);
    });

    it('should populate the selected path via writeValue', () => {
        component.writeValue('houston');
        expect(component.selectedPath()).toEqual(['USA', 'Texas', 'Houston']);
    });

    it('should clear the selection', () => {
        component.writeValue('on');
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        component.clear(new Event('click'));

        expect(component.selectedPath()).toEqual([]);
        expect(onChange).toHaveBeenCalledWith(null);
    });

    it('should open on ArrowDown and close on Escape via keyboard', () => {
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.open()).toBe(true);
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(component.open()).toBe(false);
    });

    it('should ignore keyboard interaction while disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.open()).toBe(false);
    });
});
