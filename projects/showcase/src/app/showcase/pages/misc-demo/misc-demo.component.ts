import { Component } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate';
import {
  AnimateOnScrollDirective,
  AutoFocusDirective,
  FButtonDirective,
  InputTextDirective,
  KeyFilterDirective,
  RippleDirective,
  StyleClassDirective,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

@Component({
  selector: 'lib-misc-demo',
  imports: [
    AnimateOnScrollDirective,
    AutoFocusDirective,
    FButtonDirective,
    InputTextDirective,
    KeyFilterDirective,
    RippleDirective,
    StyleClassDirective,
    DemoCardComponent,
    TranslatePipe,
  ],
  styles: [`
    @keyframes demo-fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .demo-fade-in { animation: demo-fade-in 0.5s ease-out forwards; }
  `],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">{{ 'showcase.misc.title' | translate }}</h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">{{ 'showcase.misc.subtitle' | translate }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <lib-demo-card [title]="'showcase.misc.ripple.title' | translate" [description]="'showcase.misc.ripple.description' | translate">
        <button fButton fRipple size="small">Click me</button>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.misc.autofocus.title' | translate" [description]="'showcase.misc.autofocus.description' | translate">
        <input fInputText fAutoFocus placeholder="Auto-focused" class="w-48" />
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.misc.animateonscroll.title' | translate" [description]="'showcase.misc.animateonscroll.description' | translate">
        <div fAnimateOnScroll enterClass="demo-fade-in" class="opacity-0 w-full p-4 border border-dashed border-(--f-content-border-color) rounded-lg text-sm text-(--f-text-muted-color)">
          I fade in once visible.
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.misc.styleclass.title' | translate" [description]="'showcase.misc.styleclass.description' | translate">
        <div class="w-full">
          <button fButton size="small" severity="secondary" [outlined]="true" fStyleClass="@next" toggleClass="hidden">
            Toggle content
          </button>
          <p class="text-sm text-(--f-text-muted-color) mt-2">Toggled content, hidden or shown by StyleClassDirective.</p>
        </div>
      </lib-demo-card>

      <lib-demo-card [title]="'showcase.misc.keyfilter.title' | translate" [description]="'showcase.misc.keyfilter.description' | translate">
        <input fInputText fKeyFilter="pint" placeholder="Numbers only" class="w-48" />
      </lib-demo-card>
    </div>
  `,
})
export class MiscDemoComponent {}
