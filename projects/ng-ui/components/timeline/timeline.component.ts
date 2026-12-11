import { Component, computed, contentChild, contentChildren, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FTemplateDirective } from '../shared/ftemplate.directive';

export type TimelineAlign = 'left' | 'right' | 'alternate';
export type TimelineLayout = 'vertical' | 'horizontal';

@Component({
  selector: 'f-timeline',
  imports: [NgTemplateOutlet],
  host: { '[class]': 'hostClass()' },
  template: `
    <div [class]="layout() === 'horizontal' ? 'flex items-start' : 'flex flex-col'" [style]="style()">
      @for (item of value(); track dataKey() ? getKey(item) : $index) {
        <div [class]="layout() === 'horizontal' ? 'flex-1 flex flex-col items-center' : 'flex gap-4'">
          @if (layout() === 'horizontal') {
            @if (oppositeTemplateResolved()) {
              <div class="mb-3 text-center px-2">
                <ng-container [ngTemplateOutlet]="oppositeTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
              </div>
            }
          } @else if (beforeMarker($index)) {
            <div class="flex-1 text-right pr-2">
              <ng-container [ngTemplateOutlet]="contentTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          } @else if (oppositeTemplateResolved()) {
            <div class="flex-1 text-right pr-2">
              <ng-container [ngTemplateOutlet]="oppositeTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          }

          <div [class]="layout() === 'horizontal' ? 'flex items-center w-full' : 'flex flex-col items-center'">
            @if (layout() === 'horizontal' && $index > 0) { <div class="flex-1 h-0.5 bg-(--f-content-border-color)"></div> }
            @if (markerTemplateResolved()) {
              <ng-container [ngTemplateOutlet]="markerTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
            } @else {
              <div class="w-3 h-3 rounded-full bg-primary shrink-0 ring-4 ring-(--f-content-background)"></div>
            }
            @if (layout() === 'horizontal' && $index < value().length - 1) { <div class="flex-1 h-0.5 bg-(--f-content-border-color)"></div> }
            @if (layout() !== 'horizontal' && $index < value().length - 1) { <div class="w-0.5 flex-1 bg-(--f-content-border-color) my-1"></div> }
          </div>

          @if (layout() === 'horizontal') {
            <div class="mt-3 text-center px-2">
              <ng-container [ngTemplateOutlet]="contentTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          } @else if (afterMarker($index)) {
            <div class="flex-1 pb-6">
              <ng-container [ngTemplateOutlet]="contentTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          } @else if (oppositeTemplateResolved()) {
            <div class="flex-1 pb-6">
              <ng-container [ngTemplateOutlet]="oppositeTemplateResolved()" [ngTemplateOutletContext]="{ $implicit: item }" />
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class TimelineComponent<T = unknown> {
  readonly value = input<T[]>([]);
  readonly align = input<TimelineAlign>('left');
  readonly layout = input<TimelineLayout>('vertical');
  readonly dataKey = input<string | null>(null);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly hostClass = computed(() => `block w-full ${this.styleClass()}`);

  private readonly defaultTpl = contentChild(TemplateRef);
  private readonly contentTplRef = contentChild<TemplateRef<unknown>>('content');
  private readonly oppositeTplRef = contentChild<TemplateRef<unknown>>('opposite');
  private readonly markerTplRef = contentChild<TemplateRef<unknown>>('marker');
  private readonly fTemplates = contentChildren(FTemplateDirective);

  readonly contentTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.contentTplRef() ?? this.fTemplates().find(t => t.fTemplate() === 'content')?.templateRef ?? this.defaultTpl() ?? null,
  );
  readonly oppositeTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.oppositeTplRef() ?? this.fTemplates().find(t => t.fTemplate() === 'opposite')?.templateRef ?? null,
  );
  readonly markerTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.markerTplRef() ?? this.fTemplates().find(t => t.fTemplate() === 'marker')?.templateRef ?? null,
  );

  beforeMarker(index: number): boolean {
    return this.layout() !== 'horizontal' && (this.align() === 'right' || (this.align() === 'alternate' && index % 2 === 1));
  }

  afterMarker(index: number): boolean {
    return this.layout() !== 'horizontal' && (this.align() === 'left' || (this.align() === 'alternate' && index % 2 === 0));
  }

  getKey(item: T): unknown {
    const key = this.dataKey();
    return key ? (item as Record<string, unknown>)?.[key] : undefined;
  }
}
