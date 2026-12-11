import { Component, signal } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate';
import {
  AvatarComponent,
  AvatarGroupComponent,
  BadgeComponent,
  BlockUiComponent,
  ChipComponent,
  DividerComponent,
  FButtonDirective,
  FieldsetComponent,
  FloatLabelComponent,
  IftaLabelComponent,
  ImageComponent,
  InputTextDirective,
  MessageComponent,
  MeterGroupComponent,
  OverlayBadgeComponent,
  ProgressbarComponent,
  ProgressSpinnerComponent,
  ScrollTopComponent,
  SkeletonComponent,
  TagComponent,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

@Component({
  selector: 'lib-display-demo',
  imports: [
    AvatarComponent,
    AvatarGroupComponent,
    BadgeComponent,
    BlockUiComponent,
    ChipComponent,
    DividerComponent,
    FButtonDirective,
    FieldsetComponent,
    FloatLabelComponent,
    IftaLabelComponent,
    ImageComponent,
    InputTextDirective,
    MessageComponent,
    MeterGroupComponent,
    OverlayBadgeComponent,
    ProgressbarComponent,
    ProgressSpinnerComponent,
    ScrollTopComponent,
    SkeletonComponent,
    TagComponent,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.display.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.display.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.display.badge.title' | translate">
        <f-badge value="2" />
        <f-badge value="99+" severity="success" />
        <f-badge value="!" severity="danger" size="large" />
        <f-overlaybadge value="4" severity="danger">
          <f-avatar label="JD" shape="circle" size="large" />
        </f-overlaybadge>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.tag.title' | translate">
        <f-tag value="New" />
        <f-tag value="Success" severity="success" />
        <f-tag value="Info" severity="info" />
        <f-tag value="Warn" severity="warn" />
        <f-tag value="Danger" severity="danger" />
        <f-tag value="Rounded" severity="contrast" [rounded]="true" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.chip.title' | translate">
        <f-chip label="Angular" icon="code" />
        <f-chip label="Removable" [removable]="true" (onRemove)="removed.set(true)" />
        @if (removed()) { <span class="text-xs text-(--f-text-muted-color)">removed!</span> }
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.avatar.title' | translate">
        <f-avatar label="JD" shape="circle" />
        <f-avatar icon="user" shape="circle" size="large" />
        <f-avatar-group>
          <f-avatar label="A" shape="circle" />
          <f-avatar label="B" shape="circle" />
          <f-avatar label="C" shape="circle" />
        </f-avatar-group>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.divider.title' | translate">
        <div class="w-full">
          <span>Above</span>
          <f-divider />
          <span>Below</span>
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.image.title' | translate">
        <f-image src="https://picsum.photos/200" alt="Sample" width="8rem" [preview]="true" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.message.title' | translate">
        <div class="w-full flex flex-col gap-2">
          <f-message severity="success" text="Saved successfully" />
          <f-message severity="info" text="Heads up, this is informational" />
          <f-message severity="warn" text="Check this before continuing" />
          <f-message severity="error" text="Something went wrong" />
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.progress.title' | translate">
        <div class="w-full flex flex-col gap-3">
          <f-progressbar [value]="62" />
          <f-progressbar mode="indeterminate" />
        </div>
        <f-progressspinner [size]="36" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.skeleton.title' | translate">
        <div class="w-full flex flex-col gap-2">
          <f-skeleton height="1rem" width="60%" />
          <f-skeleton height="1rem" width="90%" />
          <f-skeleton shape="circle" width="2.5rem" height="2.5rem" />
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.metergroup.title' | translate">
        <f-metergroup class="w-full" [values]="meterValues" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.fieldset.title' | translate">
        <f-fieldset legend="Shipping Address" [toggleable]="true" class="w-full">
          <p class="text-sm text-(--f-text-muted-color)">123 Main St, Springfield</p>
        </f-fieldset>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.floatlabel.title' | translate">
        <f-floatlabel class="w-64">
          <input fInputText id="fl1" placeholder=" " class="w-full" />
          <label for="fl1">Email</label>
        </f-floatlabel>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.iftalabel.title' | translate">
        <f-iftalabel class="w-64">
          <input fInputText id="il1" class="w-full" />
          <label for="il1">Username</label>
        </f-iftalabel>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.blockui.title' | translate" [description]="'showcase.display.blockui.description' | translate">
        <div class="w-full">
          <f-blockui [blocked]="blocked()" class="border border-(--f-content-border-color) rounded-lg p-6 mb-2">
            <p class="text-sm">Protected content behind an overlay.</p>
          </f-blockui>
          <button fButton size="small" severity="secondary" [outlined]="true" (click)="blocked.set(!blocked())">
            Toggle block
          </button>
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.display.scrolltop.title' | translate" [description]="'showcase.display.scrolltop.description' | translate">
        <f-scrolltop [threshold]="200" />
        <span class="text-xs text-(--f-text-muted-color)">Appears bottom-right after scrolling.</span>
      </lib-demo-card>
    </div>
  `,
})
export class DisplayDemoComponent {
  readonly removed = signal(false);
  readonly blocked = signal(false);

  readonly meterValues = [
    { label: 'Design', value: 40, color: '#6366f1' },
    { label: 'Development', value: 35, color: '#22c55e' },
    { label: 'QA', value: 15, color: '#f59e0b' },
  ];
}
