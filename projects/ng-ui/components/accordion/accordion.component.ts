import {
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { AccordionContext, AccordionPanelCtx } from './accordion.context';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

// ─── AccordionHeader — reads panel context, triggers toggle ───────────────────
// Declared before AccordionComponent: its content-query predicate below must
// reference an already-declared class, otherwise the compiled query metadata
// resolves the predicate as undefined.
@Component({
  selector: 'f-accordion-header',
  imports: [UiIconComponent],
  template: `
    <button
      #btn
      type="button"
      class="w-full flex items-center justify-between px-5 py-3.5 text-sm font-semibold text-(--f-text-color) hover:bg-(--f-content-hover-background)/80 transition-all duration-[var(--f-transition-duration)] text-left select-none focus:outline-none focus-visible:ring-focus cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
      [id]="headerId()"
      [disabled]="panelCtx.disabled()"
      [attr.aria-expanded]="panelCtx.open()"
      [attr.aria-controls]="contentId()"
      (click)="panelCtx.toggle()"
    >
      <span class="flex-1 tracking-tight"><ng-content /></span>
      <ui-icon
        name="chevron-down"
        class="text-xs text-(--f-text-muted-color) ml-3 shrink-0 transition-transform duration-200"
        [class.rotate-180]="panelCtx.open()"
      ></ui-icon>
    </button>
  `,
})
export class AccordionHeaderComponent {
  readonly panelCtx = inject(AccordionPanelCtx);
  private readonly accordionCtx = inject(AccordionContext, { optional: true });
  private readonly buttonRef = viewChild<ElementRef<HTMLButtonElement>>('btn');

  readonly disabled = computed(() => this.panelCtx.disabled());

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly headerId = computed(() => `${this.accordionCtx?.id ?? 'f-accordion'}-header-${this.panelCtx.value()}`);
  readonly contentId = computed(() => `${this.accordionCtx?.id ?? 'f-accordion'}-content-${this.panelCtx.value()}`);

  buttonEl(): HTMLButtonElement | undefined {
    return this.buttonRef()?.nativeElement;
  }

  focusButton(): void {
    this.buttonRef()?.nativeElement.focus();
  }
}

// ─── Accordion root — provides context ────────────────────────────────────────
@Component({
  selector: 'f-accordion',
  providers: [AccordionContext],
  host: {
    class: 'block',
  },
  template: `<div
    [class]="rootClass()"
    [style]="style()"
    (keydown)="onKeydown($event)"
  >
    <ng-content />
  </div>`,
})
export class AccordionComponent {
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly value = model<string | number | (string | number)[] | null>(null);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);

  readonly onOpen = output<{ value: string | number }>();
  readonly onClose = output<{ value: string | number }>();
  readonly onTabChange = output<{ value: string | number }>();
  readonly onTabClose = output<{ value: string | number }>();

  private readonly ctx = inject(AccordionContext);
  private readonly headers = contentChildren(AccordionHeaderComponent, { descendants: true });

  readonly rootClass = computed(
    () => `border border-(--f-content-border-color) rounded-lg overflow-hidden shadow-sm bg-(--f-content-background) ${this.styleClass()}`,
  );

  constructor() {
    // Set synchronously so f-accordion-panel children read the right open
    // state on their own first render — effect() below only fires after CD.
    this.ctx.setMultiple(this.multiple());
    this.syncValuesToContext();
    this.ctx.setToggleFn((v) => this.applyToggle(v));

    effect(() => this.ctx.setMultiple(this.multiple()));
    effect(() => {
      this.value();
      this.syncValuesToContext();
    });
  }

  private syncValuesToContext(): void {
    const v = this.value();
    this.ctx.setValues(v == null ? [] : Array.isArray(v) ? v : [v]);
  }

  private applyToggle(v: string | number): void {
    const current = this.value();
    if (this.multiple()) {
      const cur = Array.isArray(current) ? current : current == null ? [] : [current];
      const wasOpen = cur.includes(v);
      this.value.set(wasOpen ? cur.filter(x => x !== v) : [...cur, v]);
      this.emitToggle(v, wasOpen);
    } else {
      const wasOpen = Array.isArray(current) ? current.includes(v) : current === v;
      this.value.set(wasOpen ? null : v);
      this.emitToggle(v, wasOpen);
    }
  }

  private emitToggle(v: string | number, wasOpen: boolean): void {
    if (wasOpen) {
      this.onClose.emit({ value: v });
      this.onTabClose.emit({ value: v });
    } else {
      this.onOpen.emit({ value: v });
      this.onTabChange.emit({ value: v });
    }
  }

  onKeydown(event: KeyboardEvent): void {
    const headers = this.headers().filter(h => !h.disabled());
    if (!headers.length) return;

    const currentEl = document.activeElement;
    const currentIndex = headers.findIndex(h => h.buttonEl() === currentEl);
    if (currentIndex < 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % headers.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + headers.length) % headers.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = headers.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    headers[nextIndex].focusButton();
  }
}

// ─── AccordionPanel — provides panel-level context ────────────────────────────
@Component({
  selector: 'f-accordion-panel',
  providers: [AccordionPanelCtx],
  host: {
    '[class.opacity-50]': 'disabled()',
  },
  template: `<div
    class="border-b border-(--f-content-border-color) last:border-b-0"
  >
    <ng-content />
  </div>`,
})
export class AccordionPanelComponent {
  readonly value = input<string | number>('');
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly panelCtx = inject(AccordionPanelCtx);
  private readonly accordionCtx = inject(AccordionContext, { optional: true });

  constructor() {
    this.panelCtx.setValue(this.value());
    this.panelCtx.setDisabled(this.disabled());
    this.panelCtx.setToggleFn(() => {
      if (this.accordionCtx) {
        this.accordionCtx.toggle(this.value());
      } else {
        this.panelCtx.setOpen(!this.panelCtx.open());
      }
    });

    effect(() => this.panelCtx.setValue(this.value()));
    effect(() => this.panelCtx.setDisabled(this.disabled()));
    effect(() => {
      if (this.accordionCtx) {
        this.panelCtx.setOpen(this.accordionCtx.isOpen(this.value()));
      }
    });
  }
}

// ─── AccordionContent — shows/hides via panel context ─────────────────────────
@Component({
  selector: 'f-accordion-content',
  host: {
    class: 'block',
    role: 'region',
    '[id]': 'contentId()',
    '[attr.aria-labelledby]': 'headerId()',
    '[attr.aria-hidden]': '!panelCtx.open()',
  },
  template: `
    <div
      class="grid [transition:grid-template-rows_220ms_ease]"
      [style.grid-template-rows]="panelCtx.open() ? '1fr' : '0fr'"
    >
      <div class="overflow-hidden">
        <div
          class="px-5 pb-5 pt-1 text-sm text-(--f-text-muted-color) leading-relaxed"
        >
          <ng-content />
        </div>
      </div>
    </div>
  `,
})
export class AccordionContentComponent {
  readonly panelCtx = inject(AccordionPanelCtx);
  private readonly accordionCtx = inject(AccordionContext, { optional: true });

  readonly headerId = computed(() => `${this.accordionCtx?.id ?? 'f-accordion'}-header-${this.panelCtx.value()}`);
  readonly contentId = computed(() => `${this.accordionCtx?.id ?? 'f-accordion'}-content-${this.panelCtx.value()}`);
}
