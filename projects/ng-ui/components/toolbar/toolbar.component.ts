import { Component, input } from '@angular/core';

@Component({
  selector: 'f-toolbar',
  template: `
    <div
      role="toolbar"
      class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2.5 px-4 bg-(--f-content-background) border border-(--f-content-border-color) rounded-lg shadow-sm"
      [class]="styleClass()"
      [style]="style()"
    >
      <div class="flex items-center gap-2 flex-wrap flex-1 min-w-0">
        <ng-content select="[start],[fStart]" />
      </div>
      <div class="flex items-center gap-2 flex-wrap justify-center shrink-0">
        <ng-content select="[center],[fCenter]" />
      </div>
      <div class="flex items-center gap-2 flex-wrap flex-1 justify-start sm:justify-end min-w-0">
        <ng-content select="[end],[fEnd]" />
      </div>
      <ng-content />
    </div>
  `,
  host: {
    class: 'block',
  },
})
export class ToolbarComponent {
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
}
