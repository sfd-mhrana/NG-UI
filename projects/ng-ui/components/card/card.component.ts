import { Component, computed, contentChild, contentChildren, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FTemplateDirective } from '../shared/ftemplate.directive';

@Component({
  selector: 'f-card',
  imports: [NgTemplateOutlet],
  host: { '[class]': 'hostClass()' },
  template: `
    <div class="bg-(--f-content-background) rounded-[var(--f-card-border-radius)] shadow-[var(--f-card-shadow)] border border-(--f-content-border-color) overflow-hidden" [style]="style()">
      @if (headerTemplateResolved() || header()) {
        <div class="border-b border-(--f-content-border-color) bg-(--f-content-background)/80">
          @if (headerTemplateResolved()) {
            <ng-container [ngTemplateOutlet]="headerTemplateResolved()" />
          } @else {
            <div class="p-(--f-card-padding)">
              <h3 class="text-sm font-semibold text-(--f-text-color) tracking-tight">{{ header() }}</h3>
              @if (subheader()) {
                <p class="text-xs text-(--f-text-muted-color) mt-(--f-card-gap) leading-relaxed">{{ subheader() }}</p>
              }
            </div>
          }
        </div>
      }
      <div class="p-(--f-card-padding) flex flex-col gap-(--f-card-gap)">
        <ng-content />
        @if (contentTemplateResolved()) {
          <ng-container [ngTemplateOutlet]="contentTemplateResolved()" />
        }
      </div>
      @if (footerTemplateResolved()) {
        <div class="p-(--f-card-padding) border-t border-(--f-content-border-color) bg-(--f-content-hover-background)/50">
          <ng-container [ngTemplateOutlet]="footerTemplateResolved()" />
        </div>
      }
    </div>
  `,
})
export class CardComponent {
  readonly header = input<string>('');
  readonly subheader = input<string>('');
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly hostClass = computed(() => `block ${this.styleClass()}`);

  readonly headerTemplateRef = contentChild<TemplateRef<unknown>>('header');
  readonly footerTemplateRef = contentChild<TemplateRef<unknown>>('footer');
  readonly contentTemplateRef = contentChild<TemplateRef<unknown>>('content');
  readonly fTemplates = contentChildren(FTemplateDirective);

  readonly headerTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.headerTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'header')?.templateRef ?? null,
  );
  readonly footerTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.footerTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'footer')?.templateRef ?? null,
  );
  readonly contentTemplateResolved = computed<TemplateRef<unknown> | null>(
    () => this.contentTemplateRef() ?? this.fTemplates().find(t => t.fTemplate() === 'content')?.templateRef ?? null,
  );
}
