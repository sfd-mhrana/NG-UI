import { DOCUMENT } from '@angular/common';
import { booleanAttribute, ComponentRef, Directive, ElementRef, input, computed, effect, inject, untracked, ViewContainerRef } from '@angular/core';
import { computeButtonClasses, type ButtonIconPosition, type ButtonSeverity, type ButtonSize, type ButtonVariant } from './button.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';
import { UiIconComponent } from '../icon/ui-icon.component';

@Directive({
  selector: '[fButton]',
  host: {
    '[class]': 'hostClass()',
    '[attr.disabled]': "disabled() || loading() ? '' : null",
    '[attr.aria-disabled]': "disabled() || loading() ? 'true' : null",
    '[attr.aria-busy]': 'loading() ? \'true\' : null',
  },
})
export class FButtonDirective {
  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _doc = inject(DOCUMENT);
  private readonly _vcr = inject(ViewContainerRef);
  private _appliedContentNodes: HTMLElement[] = [];
  private _iconRefs: ComponentRef<UiIconComponent>[] = [];

  readonly severity = input<ButtonSeverity>('primary');
  readonly text = input(false, { transform: booleanAttribute });
  readonly outlined = input(false, { transform: booleanAttribute });
  readonly link = input(false, { transform: booleanAttribute });
  readonly variant = input<ButtonVariant>(null);
  readonly rounded = input(false, { transform: booleanAttribute });
  readonly raised = input(false, { transform: booleanAttribute });
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingIcon = input<string>('');
  readonly size = input<ButtonSize>(null);
  readonly label = input<string>('');
  readonly icon = input<string>('');
  readonly iconPos = input<ButtonIconPosition>('left');
  readonly ariaLabel = input<string>('');
  readonly plain = input(false, { transform: booleanAttribute });

  readonly hostClass = computed(() => computeButtonClasses({
    severity: this.severity(),
    text: this.text() || this.variant() === 'text',
    link: this.link(),
    outlined: this.outlined() || this.variant() === 'outlined',
    plain: this.plain(),
    rounded: this.rounded(),
    raised: this.raised(),
    fluid: this.fluid(),
    size: this.size(),
    iconPos: this.iconPos(),
    iconOnly: !!this.icon() && !this.label(),
  }));

  constructor() {
    blockClicksWhileDisabled(() => this.disabled() || this.loading());

    // The native `disabled` attribute does nothing on <a> and other non-form hosts, so drop them
    // out of the tab order while disabled and restore whatever tabindex the consumer set.
    const el: HTMLElement = this._el.nativeElement;
    if (!(el instanceof HTMLButtonElement || el instanceof HTMLInputElement)) {
      const originalTabindex = el.getAttribute('tabindex');
      effect(() => {
        if (this.disabled() || this.loading()) el.setAttribute('tabindex', '-1');
        else if (originalTabindex === null) el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', originalTabindex);
      });
    }

    effect(() => {
      const el = this._el.nativeElement;
      const loading = this.loading();
      const iconName = loading ? this.loadingIcon() || 'loader-circle' : this.icon();
      const label = this.label();
      const pos = this.iconPos();

      for (const n of this._appliedContentNodes) n.remove();
      for (const ref of this._iconRefs) ref.destroy();
      this._appliedContentNodes = [];
      this._iconRefs = [];

      const nodes: HTMLElement[] = [];
      const createIcon = (): HTMLElement =>
        untracked(() => {
          const ref = this._vcr.createComponent(UiIconComponent);
          ref.setInput('name', iconName);
          ref.setInput('spin', loading);
          ref.changeDetectorRef.detectChanges();
          const node: HTMLElement = ref.location.nativeElement;
          node.classList.add('shrink-0');
          this._iconRefs.push(ref);
          return node;
        });

      if (iconName && (pos === 'left' || pos === 'top')) nodes.push(createIcon());

      if (label) {
        const span = this._doc.createElement('span');
        span.textContent = label;
        nodes.push(span);
      }

      if (iconName && (pos === 'right' || pos === 'bottom')) nodes.push(createIcon());

      nodes.reverse().forEach(n => el.insertBefore(n, el.firstChild));
      this._appliedContentNodes = nodes;
    });

    effect(() => {
      const label = this.ariaLabel();
      if (label) this._el.nativeElement.setAttribute('aria-label', label);
      else if (!this.label() && this.icon()) {
        this._el.nativeElement.setAttribute('aria-label', this.icon());
      }
    });
  }
}
