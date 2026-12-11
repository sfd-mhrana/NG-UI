import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../../i18n/translate';
import {
  AutoCompleteComponent,
  ButtonGroupComponent,
  CascadeSelectComponent,
  CheckboxComponent,
  ColorPickerComponent,
  DatePickerComponent,
  FButtonDirective,
  FileUploadComponent,
  IconFieldComponent,
  InputGroupAddonComponent,
  InputGroupComponent,
  InputIconComponent,
  InputMaskDirective,
  InputNumberComponent,
  InputOtpComponent,
  InputTextDirective,
  KnobComponent,
  ListboxComponent,
  MultiSelectComponent,
  PasswordComponent,
  RadioButtonComponent,
  RatingComponent,
  SelectButtonComponent,
  SelectComponent,
  SliderComponent,
  TextareaDirective,
  ToggleButtonComponent,
  ToggleSwitchComponent,
  TreeSelectComponent,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

@Component({
  selector: 'lib-form-demo',
  imports: [
    AutoCompleteComponent,
    ButtonGroupComponent,
    CascadeSelectComponent,
    CheckboxComponent,
    ColorPickerComponent,
    DatePickerComponent,
    FButtonDirective,
    FileUploadComponent,
    IconFieldComponent,
    InputGroupAddonComponent,
    InputGroupComponent,
    InputIconComponent,
    InputMaskDirective,
    InputNumberComponent,
    InputOtpComponent,
    InputTextDirective,
    KnobComponent,
    ListboxComponent,
    MultiSelectComponent,
    PasswordComponent,
    RadioButtonComponent,
    RatingComponent,
    SelectButtonComponent,
    SelectComponent,
    SliderComponent,
    TextareaDirective,
    ToggleButtonComponent,
    ToggleSwitchComponent,
    TreeSelectComponent,
    FormsModule,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.form.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.form.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.form.button.title' | translate">
        <button fButton size="small">Primary</button>
        <button fButton size="small" severity="secondary" [outlined]="true">Secondary</button>
        <button fButton size="small" severity="danger">Danger</button>
        <f-buttongroup>
          <button fButton size="small" severity="secondary" [outlined]="true">Left</button>
          <button fButton size="small" severity="secondary" [outlined]="true">Mid</button>
          <button fButton size="small" severity="secondary" [outlined]="true">Right</button>
        </f-buttongroup>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.checkbox.title' | translate">
        <f-checkbox [(ngModel)]="checked" label="Accept terms" />
        <f-radiobutton name="opt" [value]="'a'" [(ngModel)]="radioValue" label="Option A" />
        <f-radiobutton name="opt" [value]="'b'" [(ngModel)]="radioValue" label="Option B" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.toggle.title' | translate">
        <f-toggleswitch [(ngModel)]="switchValue" />
        <f-togglebutton [(ngModel)]="toggleValue" onLabel="On" offLabel="Off" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.selectbutton.title' | translate">
        <f-selectbutton [options]="sizeOptions" [(ngModel)]="selectedSize" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.select.title' | translate">
        <f-select [options]="cityOptions" [(ngModel)]="selectedCity" placeholder="Select a city" class="w-48" />
        <f-multiselect [options]="cityOptions" [(ngModel)]="selectedCities" placeholder="Select cities" class="w-48" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.cascade.title' | translate">
        <f-cascadeselect [options]="cascadeOptions" optionChildren="children" [(ngModel)]="cascadeValue" placeholder="Pick a category" class="w-56" />
        <f-treeselect [options]="treeOptions" placeholder="Pick a node" selectionMode="checkbox" class="w-56" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.listbox.title' | translate">
        <f-listbox [options]="cityOptions" [(ngModel)]="selectedCity" [filter]="true" class="w-48" />
        <f-autocomplete [suggestions]="filteredCities()" field="label" placeholder="Search city" (completeMethod)="onAutocompleteSearch($event)" class="w-48" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.inputtext.title' | translate">
        <input fInputText placeholder="Your name" class="w-48" />
        <textarea fTextarea placeholder="Your message" rows="2" class="w-48"></textarea>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.password.title' | translate">
        <f-password placeholder="Password" [feedback]="true" class="w-48" />
        <f-iconfield class="w-48">
          <f-inputicon icon="search" />
          <input fInputText placeholder="Search" class="w-full" />
        </f-iconfield>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.inputnumber.title' | translate">
        <f-inputnumber [(ngModel)]="numberValue" [showButtons]="true" prefix="$" class="w-40" />
        <input fInputText fInputMask="(999) 999-9999" placeholder="(___) ___-____" class="w-48" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.inputotp.title' | translate">
        <f-inputotp [length]="4" [(ngModel)]="otpValue" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.slider.title' | translate">
        <div class="w-48">
          <f-slider [(ngModel)]="sliderValue" />
          <span class="text-xs text-(--f-text-muted-color)">{{ sliderValue() }}</span>
        </div>
        <f-knob [(ngModel)]="knobValue" [size]="80" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.rating.title' | translate">
        <f-rating [(ngModel)]="ratingValue" />
        <f-colorpicker [(ngModel)]="colorValue" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.datepicker.title' | translate">
        <f-datepicker [(ngModel)]="dateValue" [showIcon]="true" class="w-48" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.fileupload.title' | translate">
        <f-fileupload [multiple]="true" chooseLabel="Choose files" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.form.inputgroup.title' | translate">
        <f-inputgroup class="w-48">
          <f-inputgroupaddon>$</f-inputgroupaddon>
          <input fInputText placeholder="0.00" />
        </f-inputgroup>
        <f-inputgroup class="w-48">
          <input fInputText placeholder="username" />
          <f-inputgroupaddon>&#64;example.com</f-inputgroupaddon>
        </f-inputgroup>
      </lib-demo-card>
    </div>
  `,
})
export class FormDemoComponent {
  readonly checked = signal(false);
  readonly radioValue = signal('a');
  readonly switchValue = signal(true);
  readonly toggleValue = signal(false);
  readonly selectedSize = signal('md');
  readonly selectedCity = signal<string | null>(null);
  readonly selectedCities = signal<string[]>([]);
  readonly cascadeValue = signal<unknown>(null);
  readonly numberValue = signal(1200);
  readonly otpValue = signal('');
  readonly sliderValue = signal(40);
  readonly knobValue = signal(30);
  readonly ratingValue = signal(3);
  readonly colorValue = signal('#6366f1');
  readonly dateValue = signal<Date | null>(null);

  readonly sizeOptions = [
    { label: 'Small', value: 'sm' },
    { label: 'Medium', value: 'md' },
    { label: 'Large', value: 'lg' },
  ];

  readonly cityOptions = [
    { label: 'New York', value: 'ny' },
    { label: 'London', value: 'ldn' },
    { label: 'Tokyo', value: 'tyo' },
    { label: 'Sydney', value: 'syd' },
  ];

  readonly cascadeOptions = [
    {
      label: 'Electronics',
      children: [
        { label: 'Laptops', children: [{ label: 'Ultrabook' }, { label: 'Gaming' }] },
        { label: 'Phones', children: [{ label: 'Android' }, { label: 'iOS' }] },
      ],
    },
    {
      label: 'Furniture',
      children: [{ label: 'Chairs' }, { label: 'Tables' }],
    },
  ];

  readonly treeOptions = [
    {
      label: 'Documents',
      children: [
        { label: 'Work', children: [{ label: 'Report.docx' }, { label: 'Budget.xlsx' }] },
        { label: 'Personal', children: [{ label: 'Resume.pdf' }] },
      ],
    },
    { label: 'Downloads', children: [{ label: 'Setup.exe' }] },
  ];

  private readonly _filteredCities = signal<{ label: string }[]>([]);
  readonly filteredCities = this._filteredCities.asReadonly();

  onAutocompleteSearch(event: { query: string }): void {
    const q = event.query.toLowerCase();
    this._filteredCities.set(this.cityOptions.filter(c => c.label.toLowerCase().includes(q)));
  }
}
