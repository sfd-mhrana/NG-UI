import {
  booleanAttribute,
  Component,
  computed,
  input,
} from '@angular/core';
import {
  LucideDynamicIcon,
  LucideIcon,
  provideLucideIcons,
  isLucideIconComponent,
} from '@lucide/angular';
// Namespace import so every published Lucide icon (~1700, plus legacy
// pre-rename aliases) is registered for name-based lookup. `ui-icon` is a
// shared component published in `@flusys/ng-ui` and consumed by other
// projects/menu configs that pass arbitrary icon names at runtime — those
// names aren't statically discoverable from this repo, and `LucideDynamicIcon`
// throws `Unable to resolve icon '<name>'` for anything not registered here,
// so a hand-curated subset silently (or loudly) breaks any consumer that
// needs an icon this repo doesn't happen to reference. `provideLucideIcons`
// indexes each icon by its own name/aliases regardless of which components
// are passed in, so the namespace import doesn't need to be curated by hand.
import * as lucideNamespace from '@lucide/angular';

// `filter`'s type-guard overload can't narrow a ~1700-member union of exact
// icon-class types against the broader `LucideIcon` interface, so the guard
// still runs at runtime but the result needs an explicit cast.
const allLucideIcons = Object.values(lucideNamespace).filter(isLucideIconComponent) as unknown as LucideIcon[];

const PI_TO_LUCIDE: Record<string, string> = {
  'align-left':          'align-left',
  'angle-double-left':   'chevrons-left',
  'angle-double-right':  'chevrons-right',
  'angle-down':          'chevron-down',
  'angle-left':          'chevron-left',
  'angle-right':         'chevron-right',
  'angle-up':            'chevron-up',
  'arrow-down':          'arrow-down',
  'arrow-down-right':    'arrow-down-right',
  'arrow-left':          'arrow-left',
  'arrow-right':         'arrow-right',
  'arrow-up':            'arrow-up',
  'arrow-up-right':      'arrow-up-right',
  'bars':                'menu',
  'bell':                'bell',
  'bell-slash':          'bell-off',
  'bolt':                'zap',
  'book':                'book',
  'briefcase':           'briefcase',
  'building':            'building-2',
  'calculator':          'calculator',
  'calendar':            'calendar',
  'caret-down':          'chevron-down',
  'caret-up':            'chevron-up',
  'chart-bar':           'chart-column',
  'chart-line':          'chart-line',
  'check':               'check',
  'check-circle':        'check-circle',
  'check-square':        'check-square',
  'chevron-down':        'chevron-down',
  'chevron-left':        'chevron-left',
  'chevron-right':       'chevron-right',
  'circle':              'circle',
  'clock':               'clock',
  'cloud':               'cloud',
  'cloud-upload':        'cloud-upload',
  'code':                'code',
  'cog':                 'settings',
  'copy':                'copy',
  'database':            'database',
  'desktop':             'monitor',
  'dollar':              'dollar-sign',
  'download':            'download',
  'ellipsis-v':          'ellipsis-vertical',
  'envelope':            'mail',
  'exclamation-circle':  'alert-circle',
  'exclamation-triangle':'alert-triangle',
  'external-link':       'external-link',
  'eye':                 'eye',
  'eye-slash':           'eye-off',
  'file':                'file',
  'file-edit':           'file-pen',
  'file-excel':          'file-spreadsheet',
  'file-pdf':            'file-type',
  'file-word':           'file-type',
  'filter':              'filter',
  'folder':              'folder',
  'fw':                  '',
  'globe':               'globe',
  'home':                'home',
  'image':               'image',
  'inbox':               'inbox',
  'info-circle':         'info',
  'key':                 'key',
  'link':                'link',
  'list':                'list',
  'list-check':          'list-checks',
  'lock':                'lock',
  'map-marker':          'map-pin',
  'minus':               'minus',
  'minus-circle':        'minus-circle',
  'mobile':              'smartphone',
  'moon':                'moon',
  'palette':             'palette',
  'pencil':              'pencil',
  'percentage':          'percent',
  'play':                'play',
  'plus':                'plus',
  'plus-circle':         'plus-circle',
  'question':            'help-circle',
  'question-circle':     'help-circle',
  'refresh':             'refresh-cw',
  'reply':               'reply',
  'save':                'save',
  'search':              'search',
  'send':                'send',
  'server':              'server',
  'shield':              'shield',
  'sign-in':             'log-in',
  'sign-out':            'log-out',
  'sitemap':             'network',
  'sliders-h':           'sliders-horizontal',
  'spin':                '',
  'spinner':             'loader-circle',
  'star':                'star',
  'star-fill':           'star',
  'sun':                 'sun',
  'sync':                'refresh-cw',
  'table':               'table-2',
  'tablet':              'tablet',
  'tag':                 'tag',
  'th-large':            'layout-grid',
  'times':               'x',
  'times-circle':        'x-circle',
  'trash':               'trash-2',
  'upload':              'upload',
  'user':                'user',
  'users':               'users',
  'verified':            'badge-check',
  'video':               'video',
  'volume-up':           'volume-2',
  'window-maximize':     'maximize-2',
};

export type UiIconSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' | null;

const SEVERITY_CLASSES: Record<string, string> = {
  success: 'text-green-600',
  info: 'text-sky-600',
  warn: 'text-amber-600',
  danger: 'text-red-600',
  secondary: 'text-(--f-text-muted-color)',
  contrast: 'text-(--f-text-color)',
};

@Component({
  selector: 'ui-icon',
  imports: [LucideDynamicIcon],
  providers: [provideLucideIcons(...allLucideIcons)],
  host: {
    class: 'inline-flex items-center leading-none',
  },
  styles: [`
    :host ::ng-deep svg[lucideIcon] { display: block; }
  `],
  template: `
    @if (lucideName()) {
      <svg
        ngSkipHydration
        [lucideIcon]="lucideName()"
        [size]="resolvedSize()"
        [class]="iconClass()"
      ></svg>
    }
  `,
})
export class UiIconComponent {
  readonly name  = input<string>('');
  // Unset by default so the icon renders at `1em` — it then scales with
  // whatever font-size context (e.g. a Tailwind text-* class) surrounds it,
  // instead of always rendering at a fixed pixel size regardless of that
  // context. Pass an explicit size to opt out and pin an exact pixel value.
  readonly size  = input<number | undefined>(undefined);
  readonly spin  = input(false, { transform: booleanAttribute });
  readonly fill  = input(false, { transform: booleanAttribute });
  readonly severity = input<UiIconSeverity>(null);

  readonly resolvedSize = computed<number | string>(() => this.size() ?? '1em');

  readonly lucideName = computed(() => {
    const n = this.name();
    return PI_TO_LUCIDE[n] ?? n;
  });

  readonly iconClass = computed(() => {
    const parts: string[] = [];
    if (this.spin()) parts.push('animate-spin');
    if (this.fill() || this.name() === 'star-fill') parts.push('[&_svg]:fill-current');
    const sev = this.severity();
    if (sev) parts.push(SEVERITY_CLASSES[sev] ?? '');
    return parts.join(' ');
  });
}
