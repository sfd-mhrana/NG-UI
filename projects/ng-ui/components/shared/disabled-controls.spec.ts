import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AccordionComponent, AccordionContentComponent, AccordionHeaderComponent, AccordionPanelComponent } from '../accordion/accordion.component';
import { AutoCompleteComponent } from '../autocomplete/autocomplete.component';
import { CascadeSelectComponent } from '../cascadeselect/cascadeselect.component';
import { CheckboxComponent } from '../checkbox/checkbox.component';
import { ChipComponent } from '../chip/chip.component';
import { ColorPickerComponent } from '../colorpicker/colorpicker.component';
import { DatePickerComponent } from '../datepicker/datepicker.component';
import { FileUploadComponent } from '../fileupload/fileupload.component';
import { InplaceComponent } from '../inplace/inplace.component';
import { InputNumberComponent } from '../inputnumber/inputnumber.component';
import { InputOtpComponent } from '../inputotp/inputotp.component';
import { KnobComponent } from '../knob/knob.component';
import { ListboxComponent } from '../listbox/listbox.component';
import { OrderListComponent } from '../orderlist/orderlist.component';
import { OrganizationChartComponent } from '../organizationchart/organizationchart.component';
import { PasswordComponent } from '../password/password.component';
import { PickListComponent } from '../picklist/picklist.component';
import { RadioButtonComponent } from '../radiobutton/radiobutton.component';
import { RatingComponent } from '../rating/rating.component';
import { MultiSelectComponent } from '../select/multiselect.component';
import { SelectComponent } from '../select/select.component';
import { SelectButtonComponent } from '../selectbutton/selectbutton.component';
import { SliderComponent } from '../slider/slider.component';
import { SpeedDialComponent } from '../speeddial/speeddial.component';
import { SplitButtonComponent } from '../splitbutton/splitbutton.component';
import { TabComponent } from '../tabs/tabs.component';
import { TabsContext } from '../tabs/tabs.context';
import { ToggleButtonComponent } from '../togglebutton/togglebutton.component';
import { ToggleSwitchComponent } from '../toggleswitch/toggleswitch.component';
import { TreeComponent } from '../tree/tree.component';
import { TreeSelectComponent } from '../treeselect/treeselect.component';

interface FormDisableable {
  isDisabled(): boolean;
  setDisabledState(isDisabled: boolean): void;
}

const FORM_CONTROLS: [string, Type<FormDisableable>][] = [
  ['AutoCompleteComponent', AutoCompleteComponent],
  ['CascadeSelectComponent', CascadeSelectComponent],
  ['CheckboxComponent', CheckboxComponent],
  ['ColorPickerComponent', ColorPickerComponent],
  ['DatePickerComponent', DatePickerComponent],
  ['InputNumberComponent', InputNumberComponent],
  ['InputOtpComponent', InputOtpComponent],
  ['KnobComponent', KnobComponent],
  ['ListboxComponent', ListboxComponent],
  ['MultiSelectComponent', MultiSelectComponent],
  ['PasswordComponent', PasswordComponent],
  ['RadioButtonComponent', RadioButtonComponent],
  ['RatingComponent', RatingComponent],
  ['SelectButtonComponent', SelectButtonComponent],
  ['SelectComponent', SelectComponent],
  ['SliderComponent', SliderComponent],
  ['ToggleButtonComponent', ToggleButtonComponent],
  ['ToggleSwitchComponent', ToggleSwitchComponent],
  ['TreeSelectComponent', TreeSelectComponent],
];

const HOST_CONTROLS: [string, Type<unknown>, string?][] = [
  ...FORM_CONTROLS,
  ['ChipComponent', ChipComponent],
  ['FileUploadComponent', FileUploadComponent, 'div'],
  ['InplaceComponent', InplaceComponent],
  ['OrderListComponent', OrderListComponent],
  ['OrganizationChartComponent', OrganizationChartComponent],
  ['PickListComponent', PickListComponent],
  ['SpeedDialComponent', SpeedDialComponent],
  ['SplitButtonComponent', SplitButtonComponent],
  ['TabComponent', TabComponent],
  ['TreeComponent', TreeComponent],
];

// Click a real, enabled control inside the host: <label> and file-chooser buttons re-dispatch a
// second click natively, and a disabled inner f-button would swallow the click on its own.
function clickInside(host: HTMLElement, selector = 'input:not([type=file]):not(:disabled), button:not(:disabled)'): void {
  const target = host.querySelector<HTMLElement>(selector) ?? host.querySelector<HTMLElement>('*') ?? host;
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

describe.each(HOST_CONTROLS)('disabled host clicks — %s', (_name, type, target) => {
  let fixture: ComponentFixture<unknown>;
  let host: HTMLElement;
  let hostClick: ReturnType<typeof vi.fn<(e: Event) => void>>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [type], providers: [TabsContext] });
    fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    host = fixture.nativeElement;
    hostClick = vi.fn<(e: Event) => void>().mockName('hostClick');
    host.addEventListener('click', hostClick);
  });

  it('should swallow clicks before host listeners run while disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    clickInside(host, target);
    expect(hostClick).not.toHaveBeenCalled();
  });

  it('should prevent middle-click (auxclick) while disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    const event = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    host.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('should let clicks reach host listeners while enabled', () => {
    clickInside(host, target);
    expect(hostClick).toHaveBeenCalledTimes(1);
  });
});

describe.each(FORM_CONTROLS)('form-disabled state — %s', (_name, type) => {
  let fixture: ComponentFixture<FormDisableable>;
  let host: HTMLElement;
  let hostClick: ReturnType<typeof vi.fn<(e: Event) => void>>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [type] });
    fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    host = fixture.nativeElement;
    hostClick = vi.fn<(e: Event) => void>().mockName('hostClick');
    host.addEventListener('click', hostClick);
  });

  it('should combine the disabled input with setDisabledState', () => {
    expect(fixture.componentInstance.isDisabled()).toBe(false);
    fixture.componentInstance.setDisabledState(true);
    expect(fixture.componentInstance.isDisabled()).toBe(true);
    fixture.componentInstance.setDisabledState(false);
    fixture.componentRef.setInput('disabled', true);
    expect(fixture.componentInstance.isDisabled()).toBe(true);
  });

  it('should block host clicks while disabled through the form', () => {
    fixture.componentInstance.setDisabledState(true);
    fixture.detectChanges();
    clickInside(host);
    expect(hostClick).not.toHaveBeenCalled();
  });
});

@Component({
  imports: [SelectComponent, CheckboxComponent, ReactiveFormsModule],
  template: `
    <f-select id="select" [formControl]="selectCtrl" [options]="[]" (click)="clicks.update(c => c + 1)" />
    <f-checkbox id="checkbox" [formControl]="checkCtrl" (click)="clicks.update(c => c + 1)" />
  `,
})
class ReactiveHostComponent {
  readonly selectCtrl = new FormControl<string | null>({ value: null, disabled: true });
  readonly checkCtrl = new FormControl<boolean>({ value: false, disabled: true }, { nonNullable: true });
  readonly clicks = signal(0);
}

describe('reactive-forms disabled controls', () => {
  let fixture: ComponentFixture<ReactiveHostComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ReactiveHostComponent] });
    fixture = TestBed.createComponent(ReactiveHostComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('should render the inner control disabled when the FormControl is disabled', () => {
    expect(el.querySelector<HTMLButtonElement>('#select [data-select-trigger]')!.disabled).toBe(true);
    expect(el.querySelector<HTMLInputElement>('#checkbox input')!.disabled).toBe(true);
  });

  it('should not fire consumer (click) handlers while the FormControl is disabled', () => {
    clickInside(el.querySelector('#select')!);
    clickInside(el.querySelector('#checkbox')!);
    expect(fixture.componentInstance.clicks()).toBe(0);
  });

  it('should fire consumer (click) handlers after the FormControl is enabled', () => {
    fixture.componentInstance.selectCtrl.enable();
    fixture.componentInstance.checkCtrl.enable();
    fixture.detectChanges();
    clickInside(el.querySelector('#select')!);
    clickInside(el.querySelector('#checkbox')!);
    expect(fixture.componentInstance.clicks()).toBe(2);
  });
});

@Component({
  imports: [AccordionComponent, AccordionPanelComponent, AccordionHeaderComponent, AccordionContentComponent],
  template: `
    <f-accordion>
      <f-accordion-panel value="a" [disabled]="disabled()">
        <f-accordion-header (click)="clicks.update(c => c + 1)">A</f-accordion-header>
        <f-accordion-content>Content A</f-accordion-content>
      </f-accordion-panel>
    </f-accordion>
  `,
})
class AccordionHostComponent {
  readonly disabled = signal(true);
  readonly clicks = signal(0);
}

describe('disabled accordion header', () => {
  let fixture: ComponentFixture<AccordionHostComponent>;
  let header: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AccordionHostComponent] });
    fixture = TestBed.createComponent(AccordionHostComponent);
    fixture.detectChanges();
    header = fixture.nativeElement.querySelector('f-accordion-header');
  });

  it('should not fire consumer (click) handlers on a disabled panel header', () => {
    clickInside(header);
    expect(fixture.componentInstance.clicks()).toBe(0);
  });

  it('should fire consumer (click) handlers once the panel is enabled', () => {
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    clickInside(header);
    expect(fixture.componentInstance.clicks()).toBe(1);
  });
});
