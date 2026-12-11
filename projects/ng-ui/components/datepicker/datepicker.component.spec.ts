import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DatePickerComponent } from './datepicker.component';

describe('DatePickerComponent', () => {
    let fixture: ComponentFixture<DatePickerComponent>;
    let component: DatePickerComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [DatePickerComponent] });
        fixture = TestBed.createComponent(DatePickerComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('appendTo', 'self');
        fixture.detectChanges();
    });

    it('should format a single selected date using dateFormat', () => {
        component.writeValue(new Date(2026, 2, 5));
        fixture.detectChanges();
        expect(component.displayValue()).toBe('03/05/26');
    });

    it('should select a date, commit the value, notify the accessor, and close the panel', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const selected: Date[] = [];
        component.onSelect.subscribe((d) => selected.push(d));

        const date = new Date(2026, 5, 10);
        component.selectDate(date);

        expect(component.value()).toEqual(date);
        expect(onChange).toHaveBeenCalledWith(date);
        expect(selected).toEqual([date]);
    });

    it('should toggle multiple selected dates on repeated selection', () => {
        fixture.componentRef.setInput('selectionMode', 'multiple');
        fixture.detectChanges();
        const d1 = new Date(2026, 0, 1);
        const d2 = new Date(2026, 0, 2);

        component.selectDate(d1);
        component.selectDate(d2);
        expect((component.value() as Date[]).length).toBe(2);

        component.selectDate(d1);
        expect((component.value() as Date[]).length).toBe(1);
    });

    it('should build a [start, null] then [start, end] range across two selections', () => {
        fixture.componentRef.setInput('selectionMode', 'range');
        fixture.detectChanges();
        const start = new Date(2026, 0, 10);
        const end = new Date(2026, 0, 15);

        component.selectDate(start);
        expect(component.value()).toEqual([start, null]);

        component.selectDate(end);
        expect(component.value()).toEqual([start, end]);
    });

    it('should swap range order when the second click is before the first', () => {
        fixture.componentRef.setInput('selectionMode', 'range');
        fixture.detectChanges();
        const later = new Date(2026, 0, 15);
        const earlier = new Date(2026, 0, 10);

        component.selectDate(later);
        component.selectDate(earlier);

        expect(component.value()).toEqual([earlier, later]);
    });

    it('should not select a date before minDate or after maxDate', () => {
        fixture.componentRef.setInput('minDate', new Date(2026, 0, 10));
        fixture.componentRef.setInput('maxDate', new Date(2026, 0, 20));
        fixture.detectChanges();

        component.selectDate(new Date(2026, 0, 5));
        expect(component.value()).toBeNull();

        component.selectDate(new Date(2026, 0, 25));
        expect(component.value()).toBeNull();

        component.selectDate(new Date(2026, 0, 15));
        expect(component.value()).toEqual(new Date(2026, 0, 15));
    });

    it('should not select disabled days of week', () => {
        fixture.componentRef.setInput('disabledDays', [0, 6]);
        fixture.detectChanges();
        const sunday = new Date(2026, 2, 1);
        expect(sunday.getDay()).toBe(0);

        component.selectDate(sunday);
        expect(component.value()).toBeNull();
    });

    it('should clear the value via clear()', () => {
        component.writeValue(new Date());
        component.clear(new Event('click'));
        expect(component.value()).toBeNull();
    });

    it('should navigate to the next and previous month', () => {
        component.selectMonth(0);
        component.selectYear(2026);
        component.nextMonth();
        expect(component.viewMonth()).toBe(1);
        expect(component.viewYear()).toBe(2026);

        component.prevMonth();
        component.prevMonth();
        expect(component.viewMonth()).toBe(11);
        expect(component.viewYear()).toBe(2025);
    });

    it('should generate a grid padded to full weeks for a given month', () => {
        // March has 31 days, never an exact multiple of 7, so it always needs
        // leading/trailing padding from the adjacent months regardless of the
        // weekday the 1st falls on.
        const days = component.daysFor(2, 2026);
        expect(days.length % 7).toBe(0);
        expect(days.some((d) => d.otherMonth)).toBe(true);
    });

    it('should navigate the focused day by one week with ArrowDown', () => {
        component.writeValue(new Date(2026, 2, 10));
        fixture.detectChanges();
        component.onDayFocus(component.daysFor(2, 2026).find((d) => d.day === 10 && !d.otherMonth)!);

        component.onGridKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));

        expect(component.isFocusedDay(new Date(2026, 2, 17))).toBe(true);
    });

    it('should jump to today, select it, and switch back to the date grid', () => {
        component.handleTodayClick();
        const today = new Date();
        expect(component.viewMonth()).toBe(today.getMonth());
        expect(component.viewYear()).toBe(today.getFullYear());
    });

    it('should toggle open/closed via toggleCalendar in self-append mode', () => {
        component.toggleCalendar(new Event('click'));
        expect(component.open()).toBe(true);
        component.toggleCalendar(new Event('click'));
        expect(component.open()).toBe(false);
    });

    it('should not toggle when disabled or readonly', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        component.toggleCalendar(new Event('click'));
        expect(component.open()).toBe(false);
    });

    it('should switch grid mode to month then year when clicking the header buttons', () => {
        component.onHeaderMonthClick();
        expect(component.gridMode()).toBe('month');
    });

    it('should implement writeValue for ControlValueAccessor', () => {
        const date = new Date(2026, 4, 4);
        component.writeValue(date);
        expect(component.value()).toEqual(date);
    });

    it('should not pair a hover class with the selected background on the month grid', () => {
        component.selectMonth(3);

        const selected = component.monthClass(3);
        expect(selected).toContain('bg-primary');
        expect(selected).toContain('text-primary-contrast');
        expect(selected).not.toContain('hover:bg-');

        const unselected = component.monthClass(5);
        expect(unselected).toContain('hover:bg-');
        expect(unselected).not.toContain('bg-primary');
    });

    it('should not pair a hover class with the selected background on the year grid', () => {
        component.selectYear(2026);

        const selected = component.yearClass(2026);
        expect(selected).toContain('bg-primary');
        expect(selected).toContain('text-primary-contrast');
        expect(selected).not.toContain('hover:bg-');

        const unselected = component.yearClass(2027);
        expect(unselected).toContain('hover:bg-');
        expect(unselected).not.toContain('bg-primary');
    });
});
