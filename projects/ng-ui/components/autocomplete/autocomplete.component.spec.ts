import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UiIconComponent } from '../icon/ui-icon.component';
import { FTemplateDirective } from '../shared/ftemplate.directive';
import { AutoCompleteComponent } from './autocomplete.component';

describe('AutoCompleteComponent', () => {
    let fixture: ComponentFixture<AutoCompleteComponent>;
    let component: AutoCompleteComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [AutoCompleteComponent] });
        fixture = TestBed.createComponent(AutoCompleteComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('suggestions', [{ label: 'Apple' }, { label: 'Banana' }, { label: 'Cherry' }]);
        fixture.componentRef.setInput('delay', 0);
        fixture.detectChanges();
    });

    it('should emit completeMethod and open the panel after the debounce delay', () => {
        vi.useFakeTimers();
        const queries: string[] = [];
        component.completeMethod.subscribe((e) => queries.push(e.query));
        component.onQueryChange('a');
        vi.advanceTimersByTime(0);
        fixture.detectChanges();
        expect(component.open()).toBe(true);
        expect(queries).toEqual(['a']);
    });

    it('should not open the panel when the query is shorter than minLength', () => {
        fixture.componentRef.setInput('minLength', 2);
        fixture.detectChanges();
        component.onQueryChange('a');
        expect(component.open()).toBe(false);
    });

    it('should select a single item, update the query text, and notify the value accessor', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        const emitted: unknown[] = [];
        component.onSelect.subscribe((e) => emitted.push(e.value));

        component.selectItem(new Event('mousedown'), { label: 'Banana' });

        expect(component.query).toBe('Banana');
        expect(onChange).toHaveBeenCalledWith({ label: 'Banana' });
        expect(emitted).toEqual([{ label: 'Banana' }]);
        expect(component.open()).toBe(false);
    });

    it('should accumulate selected items and remove a chip in multiple mode', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);

        component.selectItem(new Event('mousedown'), { label: 'Apple' });
        component.selectItem(new Event('mousedown'), { label: 'Banana' });
        expect(component.selectedItems()).toEqual([{ label: 'Apple' }, { label: 'Banana' }]);

        const removed: unknown[] = [];
        component.onUnselect.subscribe((e) => removed.push(e.value));
        component.removeChip(0, new Event('click'));

        expect(component.selectedItems()).toEqual([{ label: 'Banana' }]);
        expect(removed).toEqual([{ label: 'Apple' }]);
        expect(onChange).toHaveBeenCalledWith([{ label: 'Banana' }]);
    });

    it('should navigate active index with ArrowDown/ArrowUp and select on Enter', () => {
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.activeIndex()).toBe(0);
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(component.activeIndex()).toBe(1);
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
        expect(component.activeIndex()).toBe(0);

        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(onChange).toHaveBeenCalledWith({ label: 'Apple' });
    });

    it('should close an open panel on Escape', () => {
        vi.useFakeTimers();
        component.onQueryChange('a');
        vi.advanceTimersByTime(0);
        expect(component.open()).toBe(true);
        component.onKeyDown(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(component.open()).toBe(false);
    });

    it('should clear the selection and emit onClear', () => {
        const onChange = vi.fn().mockName('onChange');
        component.registerOnChange(onChange);
        component.selectItem(new Event('mousedown'), { label: 'Apple' });
        const cleared: void[] = [];
        component.onClear.subscribe(() => cleared.push(undefined));

        component.clear(new Event('click'));

        expect(component.query).toBe('');
        expect(onChange).toHaveBeenCalledWith(null);
        expect(cleared.length).toBe(1);
    });

    it('should implement ControlValueAccessor writeValue for single selection', () => {
        component.writeValue({ label: 'Cherry' });
        expect(component.query).toBe('Cherry');
    });

    it('should implement ControlValueAccessor writeValue for multiple selection', () => {
        fixture.componentRef.setInput('multiple', true);
        fixture.detectChanges();
        component.writeValue([{ label: 'Apple' }]);
        expect(component.selectedItems()).toEqual([{ label: 'Apple' }]);
    });

    it('should not write typed text to the model unless freeText is on', () => {
        const onChange = vi.fn();
        component.registerOnChange(onChange);
        component.onQueryChange('typed');
        expect(onChange).not.toHaveBeenCalled();

        fixture.componentRef.setInput('freeText', true);
        fixture.detectChanges();
        const emitted: unknown[] = [];
        component.onChange.subscribe((v) => emitted.push(v));
        component.onQueryChange('user.id');
        expect(onChange).toHaveBeenCalledWith('user.id');
        expect(emitted).toEqual(['user.id']);
    });

    it('should clear a freeText value to an empty string', () => {
        fixture.componentRef.setInput('freeText', true);
        fixture.detectChanges();
        const onChange = vi.fn();
        component.registerOnChange(onChange);
        component.clear(new Event('click'));
        expect(onChange).toHaveBeenCalledWith('');
    });

    it('should filter suggestions case-insensitively when filterLocally is on', () => {
        component.onQueryChange('AN');
        expect(component.flatSuggestions().length).toBe(3);

        fixture.componentRef.setInput('filterLocally', true);
        fixture.detectChanges();
        expect(component.flatSuggestions()).toEqual([{ label: 'Banana' }]);
        component.onQueryChange('');
        expect(component.flatSuggestions().length).toBe(3);
    });

    it('should filter grouped suggestions and drop empty groups', () => {
        fixture.componentRef.setInput('group', true);
        fixture.componentRef.setInput('filterLocally', true);
        fixture.componentRef.setInput('suggestions', [
            { label: 'Fruit', items: [{ label: 'Apple' }, { label: 'Banana' }] },
            { label: 'Veg', items: [{ label: 'Carrot' }] },
        ]);
        fixture.detectChanges();
        component.onQueryChange('app');
        expect(component.flatSuggestions()).toEqual([{ label: 'Apple' }]);
        expect(component.rows().filter((r) => r.type === 'group').length).toBe(1);
    });

    it('should show every suggestion again on focus and open with minLength 0', () => {
        fixture.componentRef.setInput('filterLocally', true);
        fixture.componentRef.setInput('completeOnFocus', true);
        fixture.componentRef.setInput('minLength', 0);
        fixture.detectChanges();
        component.onQueryChange('cher');
        expect(component.flatSuggestions().length).toBe(1);

        component._handleFocus();
        expect(component.open()).toBe(true);
        expect(component.flatSuggestions().length).toBe(3);
    });

    it('should hide the empty panel in freeText mode', () => {
        fixture.componentRef.setInput('freeText', true);
        fixture.componentRef.setInput('filterLocally', true);
        fixture.componentRef.setInput('completeOnFocus', true);
        fixture.componentRef.setInput('minLength', 0);
        fixture.detectChanges();
        component._handleFocus();
        expect(component.panelVisible()).toBe(true);
        component.onQueryChange('zzz');
        expect(component.open()).toBe(true);
        expect(component.panelVisible()).toBe(false);
    });

    it('should toggle the panel from the dropdown chevron without taking focus from the input', () => {
        fixture.componentRef.setInput('dropdown', true);
        fixture.detectChanges();
        const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
        const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        expect(button.tabIndex).toBe(-1);

        const mousedown = new MouseEvent('mousedown', { cancelable: true });
        button.dispatchEvent(mousedown);
        expect(mousedown.defaultPrevented).toBe(true);

        button.click();
        fixture.detectChanges();
        expect(document.activeElement).toBe(input);
        expect(component.panelVisible()).toBe(true);

        button.click();
        fixture.detectChanges();
        expect(component.panelVisible()).toBe(false);
    });

    it('should label the input for assistive technology', () => {
        fixture.componentRef.setInput('ariaLabel', 'Field');
        fixture.detectChanges();
        const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        expect(input.getAttribute('aria-label')).toBe('Field');
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    function openWith(q = 'a'): void {
        vi.useFakeTimers();
        component.onQueryChange(q);
        vi.advanceTimersByTime(0);
        fixture.detectChanges();
    }

    function key(k: string): KeyboardEvent {
        const event = new KeyboardEvent('keydown', { key: k, cancelable: true });
        component.onKeyDown(event);
        fixture.detectChanges();
        return event;
    }

    function options(): HTMLElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('[role="option"]'));
    }

    describe('debounce and completeMethod', () => {
        it('should wait for the configured delay before emitting', () => {
            fixture.componentRef.setInput('delay', 200);
            fixture.detectChanges();
            vi.useFakeTimers();
            const queries: string[] = [];
            component.completeMethod.subscribe((e) => queries.push(e.query));
            component.onQueryChange('ap');
            vi.advanceTimersByTime(199);
            expect(queries).toEqual([]);
            expect(component.open()).toBe(false);
            vi.advanceTimersByTime(1);
            expect(queries).toEqual(['ap']);
        });

        it('should only emit the latest query when typing quickly', () => {
            fixture.componentRef.setInput('delay', 100);
            fixture.detectChanges();
            vi.useFakeTimers();
            const queries: string[] = [];
            component.completeMethod.subscribe((e) => queries.push(e.query));
            component.onQueryChange('a');
            vi.advanceTimersByTime(50);
            component.onQueryChange('ap');
            vi.advanceTimersByTime(50);
            component.onQueryChange('app');
            vi.advanceTimersByTime(100);
            expect(queries).toEqual(['app']);
        });

        it('should cancel a pending search and close when the query drops below minLength', () => {
            fixture.componentRef.setInput('delay', 100);
            fixture.componentRef.setInput('minLength', 2);
            fixture.detectChanges();
            vi.useFakeTimers();
            const queries: string[] = [];
            component.completeMethod.subscribe((e) => queries.push(e.query));
            component.onQueryChange('ab');
            component.onQueryChange('a');
            vi.advanceTimersByTime(500);
            expect(queries).toEqual([]);
            expect(component.open()).toBe(false);
        });

        it('should reset the active index when results arrive', () => {
            openWith();
            key('ArrowDown');
            expect(component.activeIndex()).toBe(0);
            component.onQueryChange('b');
            vi.advanceTimersByTime(0);
            expect(component.activeIndex()).toBe(-1);
        });

        it('should open with minLength 0 for an empty query', () => {
            fixture.componentRef.setInput('minLength', 0);
            fixture.detectChanges();
            openWith('');
            expect(component.open()).toBe(true);
        });

        it('should not emit after being destroyed with a pending debounce', () => {
            fixture.componentRef.setInput('delay', 100);
            fixture.detectChanges();
            vi.useFakeTimers();
            const spy = vi.fn();
            component.completeMethod.subscribe(spy);
            component.onQueryChange('ap');
            fixture.destroy();
            expect(() => vi.advanceTimersByTime(200)).not.toThrow();
            expect(spy).not.toHaveBeenCalled();
        });

        it('should not fire the blur timer after being destroyed', () => {
            vi.useFakeTimers();
            const touched = vi.fn();
            component.registerOnTouched(touched);
            component._handleBlur();
            fixture.destroy();
            vi.advanceTimersByTime(500);
            expect(touched).not.toHaveBeenCalled();
        });
    });

    describe('panel rendering', () => {
        it('should render one option per suggestion with listbox ARIA wiring', () => {
            openWith();
            const list = fixture.nativeElement.querySelector('[role="listbox"]') as HTMLElement;
            expect(list).not.toBeNull();
            expect(options().map((o) => o.textContent?.trim())).toEqual(['Apple', 'Banana', 'Cherry']);
            expect(input().getAttribute('aria-controls')).toBe(list.id);
            expect(input().getAttribute('aria-expanded')).toBe('true');
            expect(input().getAttribute('role')).toBe('combobox');
            expect(list.getAttribute('aria-multiselectable')).toBe('false');
        });

        it('should reflect the active option via aria-activedescendant and aria-selected', () => {
            openWith();
            expect(input().hasAttribute('aria-activedescendant')).toBe(false);
            key('ArrowDown');
            key('ArrowDown');
            expect(input().getAttribute('aria-activedescendant')).toBe(options()[1].id);
            expect(options()[1].getAttribute('aria-selected')).toBe('true');
            expect(options()[0].getAttribute('aria-selected')).toBe('false');
        });

        it('should show the empty message when there are no suggestions', () => {
            fixture.componentRef.setInput('suggestions', []);
            fixture.componentRef.setInput('emptyMessage', 'Nothing here');
            openWith();
            expect(fixture.nativeElement.textContent).toContain('Nothing here');
            expect(options().length).toBe(0);
        });

        it('should treat null suggestions as an empty list', () => {
            fixture.componentRef.setInput('suggestions', null);
            openWith();
            expect(component.flatSuggestions()).toEqual([]);
            expect(fixture.nativeElement.textContent).toContain('No results found');
        });

        it('should show the loader instead of options while loading', () => {
            fixture.componentRef.setInput('loading', true);
            openWith();
            expect(options().length).toBe(0);
            expect(fixture.nativeElement.textContent).not.toContain('No results found');
        });

        it('should keep the panel visible in freeText mode while loading even without results', () => {
            fixture.componentRef.setInput('freeText', true);
            fixture.componentRef.setInput('loading', true);
            fixture.componentRef.setInput('suggestions', []);
            openWith();
            expect(component.panelVisible()).toBe(true);
        });

        it('should position the panel inside the host when appendTo is self', () => {
            fixture.componentRef.setInput('appendTo', 'self');
            openWith();
            expect(component.panelClass()).toContain('absolute');
            expect(component.panelStyle()).toEqual({});
        });

        it('should use fixed positioning when appended to body', () => {
            expect(component.panelClass()).toContain('fixed');
        });

        it('should render primitive suggestions including 0', () => {
            fixture.componentRef.setInput('suggestions', [0, 1, 2]);
            openWith();
            expect(options().map((o) => o.textContent?.trim())).toEqual(['0', '1', '2']);
        });

        it('should render duplicate labels as separate options', () => {
            fixture.componentRef.setInput('suggestions', [{ label: 'Same', id: 1 }, { label: 'Same', id: 2 }]);
            openWith();
            expect(options().length).toBe(2);
            options()[1].dispatchEvent(new MouseEvent('mousedown', { cancelable: true }));
            expect(component.query).toBe('Same');
        });

        it('should render markup in labels as text, not HTML', () => {
            fixture.componentRef.setInput('suggestions', [{ label: '<img src=x onerror=alert(1)>' }]);
            openWith();
            expect(options()[0].querySelector('img')).toBeNull();
            expect(options()[0].textContent?.trim()).toBe('<img src=x onerror=alert(1)>');
        });

        it('should render group headers and number items across groups', () => {
            fixture.componentRef.setInput('group', true);
            fixture.componentRef.setInput('suggestions', [
                { label: 'Fruit', items: [{ label: 'Apple' }, { label: 'Banana' }] },
                { label: 'Veg', items: [{ label: 'Carrot' }] },
            ]);
            openWith();
            expect(fixture.nativeElement.textContent).toContain('Fruit');
            expect(fixture.nativeElement.textContent).toContain('Veg');
            expect(options().map((o) => o.id.split('-').pop())).toEqual(['0', '1', '2']);
        });

        it('should tolerate groups without a children array', () => {
            fixture.componentRef.setInput('group', true);
            fixture.componentRef.setInput('suggestions', [{ label: 'Empty' }, { label: 'Veg', items: [{ label: 'Carrot' }] }]);
            fixture.detectChanges();
            expect(component.flatSuggestions()).toEqual([{ label: 'Carrot' }]);
            expect(component.rows().length).toBe(3);
        });

        it('should honour custom group label and children keys', () => {
            fixture.componentRef.setInput('group', true);
            fixture.componentRef.setInput('optionGroupLabel', 'name');
            fixture.componentRef.setInput('optionGroupChildren', 'children');
            fixture.componentRef.setInput('suggestions', [{ name: 'G', children: [{ label: 'X' }] }]);
            fixture.detectChanges();
            expect(component.rows()[0].groupLabel).toBe('G');
            expect(component.flatSuggestions()).toEqual([{ label: 'X' }]);
        });

        it('should use a group label of empty string when the label key is missing', () => {
            fixture.componentRef.setInput('group', true);
            fixture.componentRef.setInput('suggestions', [{ items: [{ label: 'X' }] }]);
            fixture.detectChanges();
            expect(component.rows()[0].groupLabel).toBe('');
        });

        it('should select an option on mousedown and prevent the input blur', () => {
            openWith();
            const onChange = vi.fn();
            component.registerOnChange(onChange);
            const event = new MouseEvent('mousedown', { cancelable: true });
            options()[2].dispatchEvent(event);
            fixture.detectChanges();
            expect(event.defaultPrevented).toBe(true);
            expect(onChange).toHaveBeenCalledWith({ label: 'Cherry' });
            expect(component.panelVisible()).toBe(false);
        });

        it('should emit onLazyLoad near the bottom of the list only when lazy', () => {
            openWith();
            const loads: unknown[] = [];
            component.onLazyLoad.subscribe((e) => loads.push(e));
            const el = document.createElement('div');
            Object.defineProperty(el, 'scrollHeight', { value: 500 });
            Object.defineProperty(el, 'scrollTop', { value: 470 });
            Object.defineProperty(el, 'clientHeight', { value: 20 });
            const event = { target: el } as unknown as Event;
            component.onListScroll(event);
            expect(loads).toEqual([]);
            fixture.componentRef.setInput('lazy', true);
            fixture.detectChanges();
            component.onListScroll(event);
            expect(loads).toEqual([{ originalEvent: event, first: 0, last: 3 }]);
        });

        it('should not emit onLazyLoad when far from the bottom', () => {
            fixture.componentRef.setInput('lazy', true);
            fixture.detectChanges();
            const spy = vi.fn();
            component.onLazyLoad.subscribe(spy);
            const el = document.createElement('div');
            Object.defineProperty(el, 'scrollHeight', { value: 500 });
            Object.defineProperty(el, 'scrollTop', { value: 0 });
            Object.defineProperty(el, 'clientHeight', { value: 100 });
            component.onListScroll({ target: el } as unknown as Event);
            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe('keyboard', () => {
        it('should clamp ArrowDown at the last option and ArrowUp at -1', () => {
            for (let i = 0; i < 5; i++) key('ArrowDown');
            expect(component.activeIndex()).toBe(2);
            for (let i = 0; i < 5; i++) key('ArrowUp');
            expect(component.activeIndex()).toBe(-1);
        });

        it('should prevent default on arrow keys and Enter', () => {
            expect(key('ArrowDown').defaultPrevented).toBe(true);
            expect(key('ArrowUp').defaultPrevented).toBe(true);
            expect(key('Enter').defaultPrevented).toBe(true);
        });

        it('should keep the active index at -1 on ArrowDown with no suggestions', () => {
            fixture.componentRef.setInput('suggestions', []);
            fixture.detectChanges();
            key('ArrowDown');
            expect(component.activeIndex()).toBe(-1);
        });

        it('should not select anything on Enter without an active option', () => {
            const onChange = vi.fn();
            const selected = vi.fn();
            component.registerOnChange(onChange);
            component.onSelect.subscribe(selected);
            key('Enter');
            expect(onChange).not.toHaveBeenCalled();
            expect(selected).not.toHaveBeenCalled();
        });

        it('should not select undefined on Enter when the active index is stale after the list shrinks', () => {
            key('ArrowDown');
            key('ArrowDown');
            key('ArrowDown');
            fixture.componentRef.setInput('suggestions', [{ label: 'Only' }]);
            fixture.detectChanges();
            const onChange = vi.fn();
            component.registerOnChange(onChange);
            key('Enter');
            expect(onChange).not.toHaveBeenCalled();
        });

        it('should not prevent default on Escape or typing keys', () => {
            expect(key('Escape').defaultPrevented).toBe(false);
            expect(key('a').defaultPrevented).toBe(false);
        });

        it('should remove the last chip on Backspace with an empty query in multiple mode', () => {
            fixture.componentRef.setInput('multiple', true);
            fixture.detectChanges();
            component.writeValue([{ label: 'A' }, { label: 'B' }]);
            const removed: unknown[] = [];
            component.onUnselect.subscribe((e) => removed.push(e.value));
            key('Backspace');
            expect(component.selectedItems()).toEqual([{ label: 'A' }]);
            expect(removed).toEqual([{ label: 'B' }]);
        });

        it('should not remove chips on Backspace while text is typed', () => {
            fixture.componentRef.setInput('multiple', true);
            fixture.detectChanges();
            component.writeValue([{ label: 'A' }]);
            component.query = 'x';
            key('Backspace');
            expect(component.selectedItems().length).toBe(1);
        });

        it('should do nothing on Backspace with no chips', () => {
            fixture.componentRef.setInput('multiple', true);
            fixture.detectChanges();
            const spy = vi.fn();
            component.onUnselect.subscribe(spy);
            key('Backspace');
            expect(spy).not.toHaveBeenCalled();
        });

        it('should not remove anything on Backspace in single mode', () => {
            component.writeValue({ label: 'Apple' });
            component.query = '';
            const spy = vi.fn();
            component.onUnselect.subscribe(spy);
            key('Backspace');
            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe('focus and blur', () => {
        it('should emit focusEvent and not search on focus by default', () => {
            const focus = vi.fn();
            const complete = vi.fn();
            component.focusEvent.subscribe(focus);
            component.completeMethod.subscribe(complete);
            component._handleFocus();
            expect(focus).toHaveBeenCalledTimes(1);
            expect(complete).not.toHaveBeenCalled();
            expect(component.open()).toBe(false);
        });

        it('should not complete on focus when the query is shorter than minLength', () => {
            fixture.componentRef.setInput('completeOnFocus', true);
            fixture.componentRef.setInput('minLength', 2);
            fixture.detectChanges();
            component.query = 'a';
            component._handleFocus();
            expect(component.open()).toBe(false);
        });

        it('should emit completeMethod with a focus event when completeOnFocus applies', () => {
            fixture.componentRef.setInput('completeOnFocus', true);
            fixture.componentRef.setInput('minLength', 0);
            fixture.detectChanges();
            const events: { originalEvent: Event; query: string }[] = [];
            component.completeMethod.subscribe((e) => events.push(e));
            component._handleFocus();
            expect(events[0].originalEvent.type).toBe('focus');
            expect(events[0].query).toBe('');
        });

        it('should emit blurEvent immediately and close + mark touched after 150ms', () => {
            openWith();
            const blur = vi.fn();
            const touched = vi.fn();
            component.blurEvent.subscribe(blur);
            component.registerOnTouched(touched);
            component._handleBlur();
            expect(blur).toHaveBeenCalledTimes(1);
            expect(touched).not.toHaveBeenCalled();
            expect(component.open()).toBe(true);
            vi.advanceTimersByTime(150);
            expect(touched).toHaveBeenCalledTimes(1);
            expect(component.open()).toBe(false);
        });

        it('should only mark touched once for rapid repeated blurs', () => {
            vi.useFakeTimers();
            const touched = vi.fn();
            component.registerOnTouched(touched);
            component._handleBlur();
            component._handleBlur();
            vi.advanceTimersByTime(200);
            expect(touched).toHaveBeenCalledTimes(1);
        });

        it('should clear unmatched text on blur when forceSelection is on and nothing matches', () => {
            fixture.componentRef.setInput('forceSelection', true);
            fixture.componentRef.setInput('suggestions', []);
            fixture.detectChanges();
            vi.useFakeTimers();
            component.query = 'zzz';
            component._handleBlur();
            vi.advanceTimersByTime(150);
            expect(component.query).toBe('');
        });

        it('should keep the text on blur without forceSelection', () => {
            fixture.componentRef.setInput('suggestions', []);
            fixture.detectChanges();
            vi.useFakeTimers();
            component.query = 'zzz';
            component._handleBlur();
            vi.advanceTimersByTime(150);
            expect(component.query).toBe('zzz');
        });
    });

    describe('outside click', () => {
        it('should close on a document click outside the host', () => {
            openWith();
            document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            expect(component.open()).toBe(false);
        });

        it('should stay open on a click inside the host', () => {
            openWith();
            component.onDocumentClick({ target: input() } as unknown as MouseEvent);
            expect(component.open()).toBe(true);
        });

        it('should ignore document clicks while closed', () => {
            expect(() => component.onDocumentClick({ target: document.body } as unknown as MouseEvent)).not.toThrow();
            expect(component.open()).toBe(false);
        });
    });

    describe('dropdown button', () => {
        it('should emit onDropdownClick and completeMethod with the current query', () => {
            fixture.componentRef.setInput('dropdown', true);
            fixture.detectChanges();
            component.query = 'ch';
            const clicks = vi.fn();
            const queries: string[] = [];
            component.onDropdownClick.subscribe(clicks);
            component.completeMethod.subscribe((e) => queries.push(e.query));
            (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
            expect(clicks).toHaveBeenCalledTimes(1);
            expect(queries).toEqual(['ch']);
        });

        it('should show all suggestions when opened from the dropdown even if a filter query is set', () => {
            fixture.componentRef.setInput('dropdown', true);
            fixture.componentRef.setInput('filterLocally', true);
            fixture.detectChanges();
            component.onQueryChange('cher');
            expect(component.flatSuggestions().length).toBe(1);
            (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
            expect(component.flatSuggestions().length).toBe(3);
        });

        it('should not render a dropdown button by default', () => {
            expect(fixture.nativeElement.querySelector('button')).toBeNull();
        });
    });

    describe('clear icon', () => {
        it('should only show the clear icon when showClear is set and there is text', () => {
            fixture.componentRef.setInput('showClear', true);
            fixture.detectChanges();
            expect(fixture.nativeElement.querySelector('ui-icon[name="x"]')).toBeNull();
            component.writeValue({ label: 'Apple' });
            fixture.componentRef.setInput('placeholder', 'p');
            fixture.detectChanges();
            const icon = fixture.nativeElement.querySelector('ui-icon[name="x"]') as HTMLElement;
            expect(icon).not.toBeNull();
            const cleared = vi.fn();
            component.onClear.subscribe(cleared);
            icon.click();
            expect(cleared).toHaveBeenCalled();
        });

        it('should stop propagation of the clear click', () => {
            const event = new Event('click', { bubbles: true });
            const stop = vi.spyOn(event, 'stopPropagation');
            component.clear(event);
            expect(stop).toHaveBeenCalled();
        });

        it('should clear multiple selections to an empty array', () => {
            fixture.componentRef.setInput('multiple', true);
            fixture.detectChanges();
            component.writeValue([{ label: 'A' }]);
            const onChange = vi.fn();
            component.registerOnChange(onChange);
            component.clear(new Event('click'));
            expect(component.selectedItems()).toEqual([]);
            expect(onChange).toHaveBeenCalledWith([]);
        });

        it('should hide the clear icon and show a spinner while loading', () => {
            fixture.componentRef.setInput('showClear', true);
            fixture.componentRef.setInput('loading', true);
            fixture.detectChanges();
            component.writeValue({ label: 'Apple' });
            fixture.componentRef.setInput('placeholder', 'p');
            fixture.detectChanges();
            expect(fixture.nativeElement.querySelector('ui-icon[name="x"]')).toBeNull();
            const icons = fixture.debugElement.queryAll(By.directive(UiIconComponent)).map((d) => (d.componentInstance as UiIconComponent).name());
            expect(icons).toContain('loader-circle');
        });
    });

    describe('multiple mode', () => {
        beforeEach(() => {
            fixture.componentRef.setInput('multiple', true);
            fixture.detectChanges();
        });

        it('should render chips with remove buttons and drop the placeholder once chips exist', () => {
            fixture.componentRef.setInput('placeholder', 'Pick');
            fixture.detectChanges();
            expect(input().placeholder).toBe('Pick');
            component.writeValue([{ label: 'A' }, { label: 'B' }]);
            fixture.componentRef.setInput('placeholder', 'Pick ');
            fixture.detectChanges();
            const removeButtons = fixture.nativeElement.querySelectorAll('button[aria-label="Remove"]');
            expect(removeButtons.length).toBe(2);
            expect(input().placeholder).toBe('');
        });

        it('should remove the clicked chip', () => {
            component.writeValue([{ label: 'A' }, { label: 'B' }]);
            fixture.componentRef.setInput('placeholder', 'x');
            fixture.detectChanges();
            (fixture.nativeElement.querySelectorAll('button[aria-label="Remove"]')[1] as HTMLButtonElement).click();
            expect(component.selectedItems()).toEqual([{ label: 'A' }]);
        });

        it('should clear the query and emit the full array on selection', () => {
            const emitted: unknown[] = [];
            component.onChange.subscribe((v) => emitted.push(v));
            component.query = 'ap';
            component.selectItem(new Event('mousedown'), { label: 'Apple' });
            expect(component.query).toBe('');
            expect(emitted).toEqual([[{ label: 'Apple' }]]);
        });

        it('should write a non-array value as an empty selection', () => {
            component.writeValue(null);
            expect(component.selectedItems()).toEqual([]);
            component.writeValue('oops');
            expect(component.selectedItems()).toEqual([]);
        });

        it('should not write typed text to the model in freeText multiple mode', () => {
            fixture.componentRef.setInput('freeText', true);
            fixture.detectChanges();
            const onChange = vi.fn();
            component.registerOnChange(onChange);
            component.onQueryChange('typed');
            expect(onChange).not.toHaveBeenCalled();
        });

        it('should mark the listbox multiselectable', () => {
            openWith();
            expect(fixture.nativeElement.querySelector('[role="listbox"]').getAttribute('aria-multiselectable')).toBe('true');
        });
    });

    describe('labels', () => {
        it('should map nullish and empty values to an empty label', () => {
            expect(component.getLabel(null)).toBe('');
            expect(component.getLabel(undefined)).toBe('');
            expect(component.getLabel('')).toBe('');
        });

        it('should stringify falsy primitives 0 and false', () => {
            expect(component.getLabel(0)).toBe('0');
            expect(component.getLabel(false)).toBe('false');
        });

        it('should read the configured field', () => {
            fixture.componentRef.setInput('field', 'name');
            fixture.detectChanges();
            expect(component.getLabel({ name: 'N', label: 'L' })).toBe('N');
        });

        it('should keep a field value of 0 rather than falling back', () => {
            fixture.componentRef.setInput('field', 'n');
            fixture.detectChanges();
            expect(component.getLabel({ n: 0 })).toBe('0');
        });

        it('should write 0 into the query', () => {
            component.writeValue(0);
            expect(component.query).toBe('0');
        });

        it('should write null/undefined as an empty query', () => {
            component.writeValue({ label: 'Apple' });
            component.writeValue(null);
            expect(component.query).toBe('');
            component.writeValue(undefined);
            expect(component.query).toBe('');
        });

        it('should write a plain string value into the query', () => {
            component.writeValue('typed');
            expect(component.query).toBe('typed');
        });
    });

    describe('disabled state', () => {
        it('should disable the native input when the disabled input is set', () => {
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            expect(input().disabled).toBe(true);
            expect(component.isDisabled()).toBe(true);
        });

        it('should disable the native input via setDisabledState and re-enable it', () => {
            component.setDisabledState(true);
            fixture.detectChanges();
            expect(input().disabled).toBe(true);
            component.setDisabledState(false);
            fixture.detectChanges();
            expect(input().disabled).toBe(false);
        });

        it('should disable the chip input in multiple mode', async () => {
            fixture.componentRef.setInput('multiple', true);
            component.setDisabledState(true);
            fixture.detectChanges();
            await fixture.whenStable();
            expect(input().disabled).toBe(true);
        });

        it('should hide the clear icon while disabled', () => {
            fixture.componentRef.setInput('showClear', true);
            fixture.componentRef.setInput('disabled', true);
            component.writeValue({ label: 'Apple' });
            fixture.detectChanges();
            expect(fixture.nativeElement.querySelector('ui-icon[name="x"]')).toBeNull();
        });

        it('should block consumer click handlers on the host while disabled', () => {
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            const spy = vi.fn();
            (fixture.nativeElement as HTMLElement).addEventListener('click', spy);
            (fixture.nativeElement as HTMLElement).click();
            expect(spy).not.toHaveBeenCalled();
        });
    });

    describe('styling', () => {
        it('should apply styleClass and style to the host', () => {
            fixture.componentRef.setInput('styleClass', 'my-ac');
            fixture.componentRef.setInput('style', { width: '200px' });
            fixture.detectChanges();
            expect((fixture.nativeElement as HTMLElement).classList).toContain('my-ac');
            expect((fixture.nativeElement as HTMLElement).style.width).toBe('200px');
        });

        it('should show the invalid border only when invalid and touched', () => {
            fixture.componentRef.setInput('invalid', true);
            fixture.detectChanges();
            expect(component.inputClass()).toContain('border-red-400');
            fixture.componentRef.setInput('touched', false);
            fixture.detectChanges();
            expect(component.inputClass()).not.toContain('border-red-400');
        });

        it('should highlight the border while open', () => {
            openWith();
            expect(component.inputClass()).toContain('border-primary');
            expect(component.wrapperClass()).toContain('border-primary');
        });

        it('should omit aria-label when none is provided', () => {
            expect(input().hasAttribute('aria-label')).toBe(false);
        });
    });
});

@Component({
    imports: [AutoCompleteComponent, ReactiveFormsModule, FTemplateDirective],
    template: `
      <f-autocomplete [formControl]="ctrl" [suggestions]="items()" [delay]="0" appendTo="self">
        <ng-template fTemplate="item" let-item let-i="index"><b class="tpl-item">{{ i }}:{{ item.label }}</b></ng-template>
        <ng-template fTemplate="header"><div class="tpl-header">H</div></ng-template>
        <ng-template fTemplate="footer"><div class="tpl-footer">F</div></ng-template>
        <ng-template fTemplate="empty"><div class="tpl-empty">E</div></ng-template>
      </f-autocomplete>
    `,
})
class ReactiveHostComponent {
    readonly ctrl = new FormControl<unknown>({ label: 'Initial' });
    readonly items = signal<unknown[]>([{ label: 'Apple' }, { label: 'Banana' }]);
}

describe('AutoCompleteComponent in a reactive form', () => {
    let fixture: ComponentFixture<ReactiveHostComponent>;
    let host: ReactiveHostComponent;
    let ac: AutoCompleteComponent;

    beforeEach(async () => {
        TestBed.configureTestingModule({ imports: [ReactiveHostComponent] });
        fixture = TestBed.createComponent(ReactiveHostComponent);
        host = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        ac = fixture.debugElement.children[0].componentInstance;
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    function input(): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    function open(): void {
        vi.useFakeTimers();
        ac.onQueryChange('a');
        vi.advanceTimersByTime(0);
        fixture.detectChanges();
    }

    it('should show the initial control value as input text', () => {
        expect(ac.query).toBe('Initial');
    });

    it('should push a selection into the FormControl and mark dirty', () => {
        ac.selectItem(new Event('mousedown'), { label: 'Banana' });
        expect(host.ctrl.value).toEqual({ label: 'Banana' });
    });

    it('should reflect setValue from the form', () => {
        host.ctrl.setValue({ label: 'Apple' });
        expect(ac.query).toBe('Apple');
        host.ctrl.setValue(null);
        expect(ac.query).toBe('');
    });

    it('should mark the control touched only after blur settles', () => {
        vi.useFakeTimers();
        ac._handleBlur();
        expect(host.ctrl.touched).toBe(false);
        vi.advanceTimersByTime(150);
        expect(host.ctrl.touched).toBe(true);
    });

    it('should disable the native input when the control is disabled', async () => {
        host.ctrl.disable();
        fixture.detectChanges();
        expect(input().disabled).toBe(true);
        host.ctrl.enable();
        fixture.detectChanges();
        expect(input().disabled).toBe(false);
    });

    it('should render item, header and footer templates with the item context', () => {
        open();
        expect(Array.from(fixture.nativeElement.querySelectorAll('.tpl-item')).map((e) => (e as HTMLElement).textContent)).toEqual(['0:Apple', '1:Banana']);
        expect(fixture.nativeElement.querySelector('.tpl-header')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('.tpl-footer')).not.toBeNull();
    });

    it('should render the empty template when there are no suggestions', () => {
        host.items.set([]);
        open();
        expect(fixture.nativeElement.querySelector('.tpl-empty')).not.toBeNull();
        expect(fixture.nativeElement.textContent).not.toContain('No results found');
    });
});
