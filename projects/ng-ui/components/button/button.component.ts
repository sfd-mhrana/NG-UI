import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import { BadgeComponent, BadgeSeverity } from '../badge/badge.component';
import { UiIconComponent } from '../icon/ui-icon.component';
import { blockClicksWhileDisabled } from '../shared/block-disabled-clicks';

export type ButtonSeverity =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'info'
  | 'warn'
  | 'danger'
  | 'contrast'
  | 'help';

export type ButtonIconPosition = 'left' | 'right' | 'top' | 'bottom';
export type ButtonVariant = 'outlined' | 'text' | null;
export type ButtonSize = 'small' | 'large' | null;

@Component({
  selector: 'f-button',
  imports: [UiIconComponent, NgTemplateOutlet, BadgeComponent],
  template: `
    <button
      [type]="type()"
      [disabled]="isDisabled()"
      [attr.aria-disabled]="isDisabled() ? 'true' : null"
      [attr.aria-busy]="loading() ? 'true' : null"
      [attr.aria-label]="ariaLabel() || null"
      [autofocus]="autofocus()"
      [attr.tabindex]="tabindex()"
      [class]="hostClass()"
      [style]="style()"
      (click)="onClick.emit($event)"
      (focus)="onFocus.emit($event)"
      (blur)="onBlur.emit($event)"
    >
      @if (loading()) {
        @if (iconPos() === 'left' || iconPos() === 'top') {
          @if (loadingIconTemplate()) {
            <ng-container
              [ngTemplateOutlet]="loadingIconTemplate()"
            ></ng-container>
          } @else {
            <ui-icon
              [name]="loadingIcon() || 'loader-circle'"
              [spin]="true"
              class="shrink-0"
            ></ui-icon>
          }
        }
      } @else if (icon() && (iconPos() === 'left' || iconPos() === 'top')) {
        @if (iconTemplate()) {
          <ng-container [ngTemplateOutlet]="iconTemplate()"></ng-container>
        } @else {
          <ui-icon [name]="icon()" class="shrink-0"></ui-icon>
        }
      }
      @if (label()) {
        <span>{{ label() }}</span>
      }
      <ng-content />
      @if (loading()) {
        @if (iconPos() === 'right' || iconPos() === 'bottom') {
          @if (loadingIconTemplate()) {
            <ng-container
              [ngTemplateOutlet]="loadingIconTemplate()"
            ></ng-container>
          } @else {
            <ui-icon
              [name]="loadingIcon() || 'loader-circle'"
              [spin]="true"
              class="shrink-0"
            ></ui-icon>
          }
        }
      } @else if (icon() && (iconPos() === 'right' || iconPos() === 'bottom')) {
        @if (iconTemplate()) {
          <ng-container [ngTemplateOutlet]="iconTemplate()"></ng-container>
        } @else {
          <ui-icon [name]="icon()" class="shrink-0"></ui-icon>
        }
      }
    </button>
    @if (badge() !== null && badge() !== '') {
      <f-badge
        [value]="badge()"
        [severity]="badgeSeverity()"
        [styleClass]="badgeClass()"
        size="small"
        class="absolute -top-2 -right-2"
      ></f-badge>
    }
  `,
  host: {
    class: 'relative',
  },
})
export class ButtonComponent {
  readonly label = input<string>('');
  readonly icon = input<string>('');
  readonly iconPos = input<ButtonIconPosition>('left');
  readonly severity = input<ButtonSeverity>('primary');
  readonly type = input<string>('button');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingIcon = input<string>('');
  readonly text = input(false, { transform: booleanAttribute });
  readonly link = input(false, { transform: booleanAttribute });
  readonly outlined = input(false, { transform: booleanAttribute });
  readonly plain = input(false, { transform: booleanAttribute });
  readonly variant = input<ButtonVariant>(null);
  readonly raised = input(false, { transform: booleanAttribute });
  readonly rounded = input(false, { transform: booleanAttribute });
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly size = input<ButtonSize>(null);
  readonly ariaLabel = input<string>('');
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly tabindex = input<number | null>(null);
  readonly styleClass = input<string>('');
  readonly style = input<Record<string, string> | null>(null);
  readonly badge = input<string | number | null>(null);
  readonly badgeSeverity = input<BadgeSeverity>(null);
  readonly badgeClass = input<string>('');

  readonly onClick = output<MouseEvent>();
  readonly onFocus = output<FocusEvent>();
  readonly onBlur = output<FocusEvent>();

  readonly iconTemplate = contentChild<TemplateRef<unknown>>('icon');
  readonly loadingIconTemplate =
    contentChild<TemplateRef<unknown>>('loadingicon');

  readonly isDisabled = computed(() => this.disabled() || this.loading());

  constructor() {
    blockClicksWhileDisabled(this.isDisabled);
  }

  readonly hostClass = computed(() =>
    computeButtonClasses({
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
      styleClass: this.styleClass(),
    }),
  );
}

export interface ButtonClassOptions {
  severity: ButtonSeverity;
  text: boolean;
  link: boolean;
  outlined: boolean;
  rounded: boolean;
  raised: boolean;
  fluid: boolean;
  size: ButtonSize;
  iconOnly: boolean;
  plain?: boolean;
  iconPos?: ButtonIconPosition;
  styleClass?: string;
}

export function computeButtonClasses(opts: ButtonClassOptions): string {
  const {
    severity: sev,
    text: isText,
    link: isLink,
    outlined: isOutlined,
    plain: isPlain = false,
    rounded: isRounded,
    raised,
    fluid: isFluid,
    size: sz,
    iconPos = 'left',
    iconOnly,
    styleClass = '',
  } = opts;

  const isVertical = iconPos === 'top' || iconPos === 'bottom';

  const parts = [
    'inline-flex items-center justify-center cursor-pointer select-none transition-all duration-[var(--f-transition-duration)]',
    isVertical ? 'flex-col gap-1' : 'gap-2',
    'focus:outline-none focus-visible:ring-focus',
    'disabled:opacity-60 disabled:pointer-events-none',
    'active:scale-[0.97]',
    isFluid ? 'w-full' : '',
    // Padding, radius, weight and tracking all come from the active preset via the
    // f-btn utilities, so a preset can make buttons denser, squarer or bolder
    // rather than only recolouring them.
    isRounded ? 'f-btn-round' : '',
    raised ? 'shadow-md hover:shadow-lg active:shadow-sm' : '',
  ];

  const sizing =
    sz === 'small'
      ? iconOnly
        ? 'f-btn-icon-sm text-xs'
        : 'f-btn-sm text-xs'
      : sz === 'large'
        ? iconOnly
          ? 'f-btn-icon-lg text-base'
          : 'f-btn-lg text-base'
        : iconOnly
          ? 'f-btn-icon text-sm'
          : 'f-btn text-sm';

  let variant = '';
  if (isLink) {
    variant = 'text-primary hover:underline bg-transparent border-none p-0 rounded-none';
  } else if (isText) {
    variant = isPlain ? plainVariant('text') : textVariant(sev);
  } else if (isOutlined) {
    variant = isPlain ? plainVariant('outlined') : outlinedVariant(sev);
  } else {
    variant = isPlain ? plainVariant('solid') : solidVariant(sev);
  }

  return [...parts, sizing, variant, styleClass].filter(Boolean).join(' ');
}

export function severitySolidBackground(sev: ButtonSeverity): string {
  const map: Record<ButtonSeverity, string> = {
    primary: 'bg-primary text-primary-contrast hover:bg-primary-emphasis',
    secondary:
      'bg-(--f-content-hover-background) text-(--f-text-color) hover:bg-(--f-content-hover-background)',
    success: 'bg-green-500 text-white hover:bg-green-600',
    info: 'bg-sky-500 text-white hover:bg-sky-600',
    warn: 'bg-yellow-500 text-white hover:bg-yellow-600',
    danger: 'bg-red-500 text-white hover:bg-red-600',
    contrast: 'bg-surface-900 text-surface-0 hover:bg-surface-800',
    help: 'bg-purple-500 text-white hover:bg-purple-600',
  };
  return map[sev] ?? map.primary;
}

function solidVariant(sev: ButtonSeverity): string {
  const activeMap: Partial<Record<ButtonSeverity, string>> = {
    primary: 'active:bg-primary-emphasis',
    secondary: 'active:bg-(--f-content-hover-background)',
    success: 'active:bg-green-700',
    info: 'active:bg-sky-700',
    warn: 'active:bg-yellow-700',
    danger: 'active:bg-red-700',
    contrast: 'active:bg-surface-700',
    help: 'active:bg-purple-700',
  };
  const border =
    sev === 'secondary'
      ? 'border border-(--f-content-border-color) shadow-sm'
      : 'border border-transparent';
  return `${severitySolidBackground(sev)} ${activeMap[sev]} ${border}`;
}

function outlinedVariant(sev: ButtonSeverity): string {
  const map: Record<ButtonSeverity, string> = {
    primary:
      'bg-transparent text-primary border border-primary hover:bg-primary/10 active:bg-primary/20',
    secondary:
      'bg-transparent text-(--f-text-muted-color) border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) active:bg-(--f-content-hover-background)',
    success:
      'bg-transparent text-green-600 border border-green-500 hover:bg-green-50 active:bg-green-100',
    info: 'bg-transparent text-sky-600 border border-sky-500 hover:bg-sky-50 active:bg-sky-100',
    warn: 'bg-transparent text-yellow-600 border border-yellow-500 hover:bg-yellow-50 active:bg-yellow-100',
    danger:
      'bg-transparent text-red-600 border border-red-500 hover:bg-red-50 active:bg-red-100',
    contrast:
      'bg-transparent text-(--f-text-color) border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) active:bg-(--f-content-hover-background)',
    help: 'bg-transparent text-purple-600 border border-purple-500 hover:bg-purple-50 active:bg-purple-100',
  };
  return map[sev] ?? map.primary;
}

function textVariant(sev: ButtonSeverity): string {
  const map: Record<ButtonSeverity, string> = {
    primary:
      'bg-transparent text-primary hover:bg-primary/10 active:bg-primary/20 border border-transparent',
    secondary:
      'bg-transparent text-(--f-text-muted-color) hover:bg-(--f-content-hover-background) active:bg-(--f-content-hover-background) border border-transparent',
    success:
      'bg-transparent text-green-600 hover:bg-green-50 active:bg-green-100 border border-transparent',
    info: 'bg-transparent text-sky-600 hover:bg-sky-50 active:bg-sky-100 border border-transparent',
    warn: 'bg-transparent text-yellow-600 hover:bg-yellow-50 active:bg-yellow-100 border border-transparent',
    danger:
      'bg-transparent text-red-600 hover:bg-red-50 active:bg-red-100 border border-transparent',
    contrast:
      'bg-transparent text-(--f-text-color) hover:bg-(--f-content-hover-background) active:bg-(--f-content-hover-background) border border-transparent',
    help: 'bg-transparent text-purple-600 hover:bg-purple-50 active:bg-purple-100 border border-transparent',
  };
  return map[sev] ?? map.primary;
}

function plainVariant(kind: 'solid' | 'outlined' | 'text'): string {
  if (kind === 'solid') {
    return 'bg-(--f-text-color) text-(--f-content-background) hover:opacity-90 active:opacity-80 border border-transparent';
  }
  if (kind === 'outlined') {
    return 'bg-transparent text-(--f-text-color) border border-(--f-content-border-color) hover:bg-(--f-content-hover-background) active:bg-(--f-content-hover-background)';
  }
  return 'bg-transparent text-(--f-text-color) hover:bg-(--f-content-hover-background) active:bg-(--f-content-hover-background) border border-transparent';
}
