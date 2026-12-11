import { Component, input } from '@angular/core';

@Component({
  selector: 'lib-demo-card',
  template: `
    <div class="border border-(--f-content-border-color) rounded-lg p-5 bg-(--f-content-background)">
      <div class="mb-4">
        <h3 class="text-sm font-semibold text-(--f-text-color)">{{ title() }}</h3>
        @if (description()) {
          <p class="text-xs text-(--f-text-muted-color) mt-0.5">{{ description() }}</p>
        }
      </div>
      <div class="flex flex-wrap items-start gap-3">
        <ng-content />
      </div>
    </div>
  `,
})
export class DemoCardComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
}
