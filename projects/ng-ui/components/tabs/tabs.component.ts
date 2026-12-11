import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { UiIconComponent } from '../icon/ui-icon.component';
import { TabsContext } from './tabs.context';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

// ─── Tabs root — provides context ─────────────────────────────────────────────
@Component({
  selector: 'f-tabs',
  providers: [TabsContext],
  host: { class: 'block' },
  template: `<div [class]="'flex flex-col h-full ' + styleClass()" [style]="style()"><ng-content /></div>`,
})
export class TabsComponent {
  readonly value = model<string | number>(0);
  readonly scrollable = input(false, { transform: booleanAttribute });
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly onTabChange = output<{ value: string | number }>();
  private readonly ctx = inject(TabsContext);

  constructor() {
    // Set synchronously so f-tabpanel children read the right value on their
    // own first render — effect() below only fires after CD, which is too
    // late for content already being created in the same pass (e.g. tab
    // panels rendered via *ngTemplateOutlet inside an @if).
    this.ctx.setActive(this.value());
    this.ctx.setScrollable(this.scrollable());

    // Sync external value input → context
    effect(() => { this.ctx.setActive(this.value()); });
    effect(() => { this.ctx.setScrollable(this.scrollable()); });

    // Sync context (tab clicks) → model + output
    effect(() => {
      const v = this.ctx.active();
      untracked(() => {
        if (this.value() !== v) {
          this.value.set(v);
          this.onTabChange.emit({ value: v });
        }
      });
    });
  }
}

// ─── Tab — individual clickable tab button ────────────────────────────────────
// Declared before TabListComponent: its content-query predicate below must
// reference an already-declared class, otherwise the compiled query metadata
// resolves the predicate as undefined.
@Component({
  selector: 'f-tab',
  imports: [UiIconComponent],
  host: { '[class]': 'hostClass()' },
  template: `
    <button
      #btn
      type="button"
      role="tab"
      [class]="tabClass()"
      [disabled]="disabled()"
      [id]="triggerId()"
      [attr.aria-controls]="panelId()"
      [attr.aria-selected]="isActive() ? 'true' : 'false'"
      [attr.tabindex]="isActive() ? 0 : -1"
      (click)="onClick()"
    >
      <ng-content />
    </button>
    @if (closable()) {
      <button
        type="button"
        aria-label="Close"
        class="w-4 h-4 my-auto mr-2 flex items-center justify-center rounded-full hover:bg-(--f-content-border-color) text-(--f-text-muted-color) hover:text-(--f-text-hover-color) transition-all duration-[var(--f-transition-duration)] cursor-pointer focus:outline-none focus-visible:ring-focus"
        (click)="onCloseClick($event)"
      >
        <ui-icon name="times" class="text-[9px]"></ui-icon>
      </button>
    }
  `,
})
export class TabComponent {
  private readonly ctx = inject(TabsContext);
  private readonly buttonRef = viewChild<ElementRef<HTMLButtonElement>>('btn');
  readonly value = input<string | number>('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly closable = input(false, { transform: booleanAttribute });
  readonly isActive = computed(() => this.ctx.active() === this.value());

  readonly onClose = output<{ originalEvent: Event; value: string | number }>();

  constructor() {
    blockClicksWhileDisabled(this.disabled);
  }

  readonly triggerId = computed(() => `f-tab-trigger-${this.value()}`);
  readonly panelId = computed(() => `f-tab-panel-${this.value()}`);

  readonly hostClass = computed(() => {
    const base = 'inline-flex items-stretch border-b-[2.5px] -mb-px transition-all duration-[var(--f-transition-duration)]';
    return this.isActive() ? `${base} border-primary` : `${base} border-transparent hover:border-(--f-content-border-color)`;
  });

  readonly tabClass = computed(() => {
    const base = 'px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-[var(--f-transition-duration)] inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-focus cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 select-none';
    return this.isActive()
      ? `${base} text-primary`
      : `${base} text-(--f-text-muted-color) hover:text-(--f-text-hover-color) hover:bg-(--f-content-hover-background)/60`;
  });

  buttonEl(): HTMLButtonElement | undefined {
    return this.buttonRef()?.nativeElement;
  }

  focusButton(): void {
    this.buttonRef()?.nativeElement.focus();
  }

  onClick(): void {
    if (!this.disabled()) this.ctx.setActive(this.value());
  }

  onCloseClick(e: Event): void {
    e.stopPropagation();
    this.onClose.emit({ originalEvent: e, value: this.value() });
  }
}

// ─── TabList — wraps tab buttons, with optional scroll navigators ────────────
@Component({
  selector: 'f-tablist',
  imports: [UiIconComponent],
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-1">
      @if (ctx.scrollable() && showPrevButton()) {
        <button
          type="button"
          class="shrink-0 w-7 h-7 flex items-center justify-center rounded-md text-(--f-text-muted-color) hover:text-(--f-text-color) hover:bg-(--f-content-hover-background) transition-colors cursor-pointer focus:outline-none focus-visible:ring-focus"
          aria-label="Scroll back"
          (click)="scrollBy(-1)"
        >
          <ui-icon name="chevron-left" [size]="14"></ui-icon>
        </button>
      }
      <div #scrollContainer [class]="containerClass()" (scroll)="updateScrollButtons()">
        <div [class]="listClass()" role="tablist" (keydown)="onKeydown($event)">
          <ng-content />
        </div>
      </div>
      @if (ctx.scrollable() && showNextButton()) {
        <button
          type="button"
          class="shrink-0 w-7 h-7 flex items-center justify-center rounded-md text-(--f-text-muted-color) hover:text-(--f-text-color) hover:bg-(--f-content-hover-background) transition-colors cursor-pointer focus:outline-none focus-visible:ring-focus"
          aria-label="Scroll forward"
          (click)="scrollBy(1)"
        >
          <ui-icon name="chevron-right" [size]="14"></ui-icon>
        </button>
      }
    </div>
  `,
})
export class TabListComponent {
  readonly ctx = inject(TabsContext);
  private readonly tabs = contentChildren(TabComponent);
  private readonly scrollContainerRef = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');
  private readonly destroyRef = inject(DestroyRef);

  private readonly _showPrevButton = signal(false);
  readonly showPrevButton = this._showPrevButton.asReadonly();
  private readonly _showNextButton = signal(false);
  readonly showNextButton = this._showNextButton.asReadonly();

  private resizeObserver?: ResizeObserver;

  readonly containerClass = computed(() =>
    this.ctx.scrollable() ? 'flex-1 min-w-0 overflow-x-auto scrollbar-none' : 'flex-1 min-w-0',
  );

  readonly listClass = computed(() => {
    const base = 'flex border-b border-(--f-content-border-color) gap-0';
    return this.ctx.scrollable() ? `${base} w-max` : `${base} flex-wrap`;
  });

  constructor() {
    afterNextRender(() => {
      this.updateScrollButtons();
      const el = this.scrollContainerRef()?.nativeElement;
      if (el) {
        this.resizeObserver = new ResizeObserver(() => this.updateScrollButtons());
        this.resizeObserver.observe(el);
      }
    });
    this.destroyRef.onDestroy(() => this.resizeObserver?.disconnect());
  }

  updateScrollButtons(): void {
    if (!this.ctx.scrollable()) {
      this._showPrevButton.set(false);
      this._showNextButton.set(false);
      return;
    }
    const el = this.scrollContainerRef()?.nativeElement;
    if (!el) return;
    this._showPrevButton.set(el.scrollLeft > 1);
    this._showNextButton.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }

  scrollBy(direction: 1 | -1): void {
    const el = this.scrollContainerRef()?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
  }

  onKeydown(e: KeyboardEvent): void {
    const tabs = this.tabs().filter(t => !t.disabled());
    if (!tabs.length) return;
    const currentEl = document.activeElement;
    const currentIndex = tabs.findIndex(t => t.buttonEl() === currentEl);

    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIndex = currentIndex < 0 ? 0 : (currentIndex - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex === null) return;
    e.preventDefault();
    tabs[nextIndex].focusButton();
    tabs[nextIndex].buttonEl()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

// ─── TabPanels — wrapper around individual panels ─────────────────────────────
@Component({
  selector: 'f-tabpanels',
  host: { class: 'block' },
  template: `<div class="pt-5 h-full min-h-0"><ng-content /></div>`,
})
export class TabPanelsComponent {}

// ─── TabPanel — renders content only when active ──────────────────────────────
@Component({
  selector: 'f-tabpanel',
  host: {
    class: 'block',
    role: 'tabpanel',
    '[class.hidden]': '!isActive()',
    '[id]': 'panelId()',
    '[attr.aria-labelledby]': 'triggerId()',
  },
  template: `@if (isActive()) { <ng-content /> }`,
})
export class TabPanelComponent {
  private readonly ctx = inject(TabsContext);
  readonly value = input<string | number>('');
  readonly header = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly isActive = computed(() => this.ctx.active() === this.value());

  readonly triggerId = computed(() => `f-tab-trigger-${this.value()}`);
  readonly panelId = computed(() => `f-tab-panel-${this.value()}`);
}
