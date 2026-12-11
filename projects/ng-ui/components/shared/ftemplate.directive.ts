import { Directive, inject, input, TemplateRef } from '@angular/core';

@Directive({ selector: 'ng-template[fTemplate]' })
export class FTemplateDirective {
  readonly fTemplate = input<string>('');
  readonly templateRef = inject(TemplateRef);
}
