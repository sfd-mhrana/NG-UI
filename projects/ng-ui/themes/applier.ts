import { ColorPalette, SurfacePalette, NOIR_PRIMARY, PRIMARY_PALETTES, SURFACE_PALETTES } from './palettes';
import { PresetName, PRESETS, ThemePreset } from './presets';

function setVar(name: string, value: string, root: HTMLElement): void {
  root.style.setProperty(name, value);
}

function ownEntry<T>(record: Record<string, T>, key: string | null | undefined): T | undefined {
  return key != null && Object.hasOwn(record, key) ? record[key] : undefined;
}

// ─── Primary color ─────────────────────────────────────────────────────────────

export function applyPrimaryPalette(palette: ColorPalette, isDark = false, root = document.documentElement): void {
  const shades = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;
  for (const shade of shades) {
    setVar(`--f-primary-${shade}`, palette[shade], root);
  }
  const isNoir = palette['50'].startsWith('var(');
  // Skins that paint their own chrome from the primary ramp — the modern shell's
  // gradient canvas — need to know the ramp is a neutral: ink that reads over a
  // saturated colour is unreadable over pale grey. Published as a class because CSS
  // cannot branch on a custom property's value.
  root.classList.toggle('f-primary-noir', isNoir);
  if (isNoir) {
    if (isDark) {
      setVar('--f-primary-color', 'var(--f-surface-50)', root);
      setVar('--f-primary-hover-color', 'var(--f-surface-200)', root);
      setVar('--f-primary-active-color', 'var(--f-surface-300)', root);
      setVar('--f-primary-contrast-color', 'var(--f-surface-950)', root);
    } else {
      setVar('--f-primary-color', 'var(--f-surface-950)', root);
      setVar('--f-primary-hover-color', 'var(--f-surface-800)', root);
      setVar('--f-primary-active-color', 'var(--f-surface-700)', root);
      setVar('--f-primary-contrast-color', '#ffffff', root);
    }
  } else {
    if (isDark) {
      setVar('--f-primary-color', 'var(--f-primary-400)', root);
      setVar('--f-primary-hover-color', 'var(--f-primary-300)', root);
      setVar('--f-primary-active-color', 'var(--f-primary-200)', root);
      setVar('--f-primary-contrast-color', 'var(--f-surface-900)', root);
    } else {
      setVar('--f-primary-color', 'var(--f-primary-500)', root);
      setVar('--f-primary-hover-color', 'var(--f-primary-600)', root);
      setVar('--f-primary-active-color', 'var(--f-primary-700)', root);
      setVar('--f-primary-contrast-color', '#ffffff', root);
    }
  }
}

// ─── Surface palette ───────────────────────────────────────────────────────────

export function applySurfacePalette(palette: SurfacePalette, root = document.documentElement): void {
  setVar('--f-surface-0', palette[0], root);
  const shades = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;
  for (const shade of shades) {
    setVar(`--f-surface-${shade}`, palette[shade], root);
  }
}

// ─── Semantic tokens ───────────────────────────────────────────────────────────

export function applyLightSemantics(root = document.documentElement): void {
  setVar('--f-text-color', 'var(--f-surface-700)', root);
  setVar('--f-text-hover-color', 'var(--f-surface-800)', root);
  setVar('--f-text-muted-color', 'var(--f-surface-500)', root);
  setVar('--f-text-hover-muted-color', 'var(--f-surface-600)', root);
  setVar('--f-content-background', 'var(--f-surface-0)', root);
  setVar('--f-content-hover-background', 'var(--f-surface-50)', root);
  setVar('--f-content-hover-color', 'var(--f-surface-700)', root);
  setVar('--f-content-border-color', 'var(--f-surface-200)', root);
  setVar('--f-highlight-background', 'var(--f-primary-50)', root);
  setVar('--f-highlight-color', 'var(--f-primary-700)', root);
  setVar('--f-highlight-focus-background', 'var(--f-primary-100)', root);
  setVar('--f-highlight-focus-color', 'var(--f-primary-800)', root);
  setVar('--f-overlay-popover-background', 'var(--f-surface-0)', root);
  setVar('--f-mask-background', 'rgba(0,0,0,0.4)', root);
  setVar('--f-form-field-background', 'var(--f-surface-0)', root);
  setVar('--f-form-field-filled-background', 'var(--f-surface-100)', root);
  setVar('--f-form-field-border-color', 'var(--f-surface-300)', root);
  setVar('--f-form-field-hover-border-color', 'var(--f-surface-400)', root);
  setVar('--f-form-field-focus-border-color', 'var(--f-primary-500)', root);
  setVar('--f-form-field-disabled-background', 'var(--f-surface-100)', root);
  setVar('--f-form-field-disabled-color', 'var(--f-surface-400)', root);
  setVar('--f-form-field-color', 'var(--f-surface-900)', root);
  setVar('--f-form-field-placeholder-color', 'var(--f-surface-400)', root);
  setVar('--f-track-background', 'var(--f-surface-100)', root);
  setVar('--f-track-item-background', 'var(--f-surface-0)', root);
}

export function applyDarkSemantics(root = document.documentElement): void {
  setVar('--f-text-color', 'var(--f-surface-100)', root);
  setVar('--f-text-hover-color', 'var(--f-surface-50)', root);
  setVar('--f-text-muted-color', 'var(--f-surface-400)', root);
  setVar('--f-text-hover-muted-color', 'var(--f-surface-300)', root);
  setVar('--f-content-background', 'var(--f-surface-900)', root);
  setVar('--f-content-hover-background', 'var(--f-surface-800)', root);
  setVar('--f-content-hover-color', 'var(--f-surface-100)', root);
  setVar('--f-content-border-color', 'var(--f-surface-700)', root);
  setVar('--f-highlight-background', 'color-mix(in srgb, var(--f-primary-400), transparent 84%)', root);
  setVar('--f-highlight-color', 'rgba(255,255,255,0.87)', root);
  setVar('--f-highlight-focus-background', 'color-mix(in srgb, var(--f-primary-400), transparent 76%)', root);
  setVar('--f-highlight-focus-color', 'rgba(255,255,255,0.87)', root);
  setVar('--f-overlay-popover-background', 'var(--f-surface-800)', root);
  setVar('--f-mask-background', 'rgba(0,0,0,0.6)', root);
  setVar('--f-form-field-background', 'var(--f-surface-800)', root);
  setVar('--f-form-field-filled-background', 'var(--f-surface-700)', root);
  setVar('--f-form-field-border-color', 'var(--f-surface-700)', root);
  setVar('--f-form-field-hover-border-color', 'var(--f-surface-600)', root);
  setVar('--f-form-field-focus-border-color', 'var(--f-primary-400)', root);
  setVar('--f-form-field-disabled-background', 'var(--f-surface-700)', root);
  setVar('--f-form-field-disabled-color', 'var(--f-surface-500)', root);
  setVar('--f-form-field-color', 'var(--f-surface-50)', root);
  setVar('--f-form-field-placeholder-color', 'var(--f-surface-500)', root);
  setVar('--f-track-background', 'var(--f-surface-950)', root);
  setVar('--f-track-item-background', 'var(--f-surface-800)', root);
}

// ─── Preset tokens ─────────────────────────────────────────────────────────────

export function applyPreset(preset: ThemePreset, root = document.documentElement): void {
  // Semantic radius steps — what the layout SCSS and the component templates name.
  setVar('--f-content-border-radius', preset.borderRadius, root);
  setVar('--f-border-radius-sm', preset.borderRadiusSm, root);
  setVar('--f-border-radius-md', preset.borderRadius, root);
  setVar('--f-border-radius-lg', preset.borderRadiusLg, root);
  setVar('--f-border-radius-xl', preset.borderRadiusXl, root);
  // The two ends of Tailwind's rounded-* scale that the semantic steps don't cover.
  // Without them `rounded-xs` / `rounded-3xl` / `rounded-4xl` keep Tailwind's fixed
  // defaults and stay the same shape no matter which preset is active.
  setVar('--f-radius-xs', preset.radiusXs, root);
  setVar('--f-radius-3xl', preset.radius3xl, root);
  setVar('--f-radius-4xl', preset.radius4xl, root);

  setVar('--f-border-width', preset.borderWidth, root);
  setVar('--f-transition-duration', preset.transitionDuration, root);
  setVar('--f-focus-ring-width', preset.focusRingWidth, root);
  setVar('--f-focus-ring-style', preset.focusRingStyle, root);
  setVar('--f-focus-ring-color', 'var(--f-primary-color)', root);
  setVar('--f-focus-ring-offset', preset.focusRingOffset, root);
  setVar('--f-focus-ring-shadow', 'none', root);
  setVar('--f-shadow-sm', preset.shadowSm, root);
  setVar('--f-shadow', preset.shadow, root);
  setVar('--f-shadow-lg', preset.shadowLg, root);
  setVar('--f-shadow-xl', preset.shadowXl, root);
  setVar('--f-shadow-2xl', preset.shadow2xl, root);

  // Control density and shape. Fields and buttons read these instead of fixed
  // padding classes, so a preset controls how airy or dense the whole UI reads.
  setVar('--f-field-padding-x', preset.fieldPaddingX, root);
  setVar('--f-field-padding-y', preset.fieldPaddingY, root);
  setVar('--f-field-border-radius', preset.fieldBorderRadius, root);
  setVar('--f-field-font-weight', preset.fieldFontWeight, root);

  setVar('--f-button-padding-x', preset.buttonPaddingX, root);
  setVar('--f-button-padding-y', preset.buttonPaddingY, root);
  setVar('--f-button-border-radius', preset.buttonBorderRadius, root);
  setVar('--f-button-font-weight', preset.buttonFontWeight, root);
  setVar('--f-button-letter-spacing', preset.buttonLetterSpacing, root);

  setVar('--f-overlay-border-radius', preset.overlayBorderRadius, root);
  setVar('--f-overlay-shadow', preset.overlayShadow, root);

  setVar('--f-card-border-radius', preset.cardBorderRadius, root);
  setVar('--f-card-padding', preset.cardPadding, root);
  setVar('--f-card-gap', preset.cardGap, root);
  setVar('--f-card-shadow', preset.cardShadow, root);

  setVar('--f-sidebar-border-width', preset.sidebarBorderWidth, root);
  setVar('--f-sidebar-radius', preset.sidebarRadius, root);
  setVar('--f-sidebar-shadow', preset.sidebarShadow, root);
  setVar('--f-topbar-border-width', preset.topbarBorderWidth, root);
  setVar('--f-topbar-shadow', preset.topbarShadow, root);
  setVar('--f-menuitem-active-radius', preset.menuItemActiveRadius, root);
  setVar('--f-menuitem-active-border-width', preset.menuItemActiveBorderWidth, root);

  const sb = preset.selectButton;
  setVar('--f-selectbutton-background', sb.background, root);
  setVar('--f-selectbutton-border-color', sb.borderColor, root);
  setVar('--f-selectbutton-divider-color', sb.dividerColor, root);
  setVar('--f-selectbutton-padding', sb.padding, root);
  setVar('--f-selectbutton-item-color', sb.itemColor, root);
  setVar('--f-selectbutton-item-hover-background', sb.itemHoverBackground, root);
  setVar('--f-selectbutton-checked-background', sb.checkedBackground, root);
  setVar('--f-selectbutton-checked-color', sb.checkedColor, root);
  setVar('--f-selectbutton-checked-shadow', sb.checkedShadow, root);
  setVar('--f-selectbutton-font-weight', sb.fontWeight, root);
  setVar('--f-selectbutton-item-border-radius', sb.itemBorderRadius, root);

  // The active preset, published for the rare rule that cannot be expressed as a
  // token — a skin that needs to know it is being asked for a square, borderless
  // or motionless design language rather than reading each token back out.
  root.dataset['fPreset'] = preset.name;
}

// ─── Full theme application ────────────────────────────────────────────────────

export interface ApplyThemeOptions {
  preset?: PresetName;
  primary?: string;
  surface?: string | null;
  darkTheme?: boolean;
}

/** The options the last `applyTheme` ran with, so a later re-apply — the dark-mode
    flip, above all — rebuilds the theme the user is actually looking at instead of
    the one the app booted with. */
let appliedTheme: ApplyThemeOptions = {};

export function getAppliedTheme(): ApplyThemeOptions {
  return { ...appliedTheme };
}

export function applyTheme(options: ApplyThemeOptions, root = document.documentElement): void {
  appliedTheme = { ...options };
  const presetName = (options.preset ?? 'Aura') as PresetName;
  const preset = ownEntry(PRESETS, presetName) ?? PRESETS['Aura'];
  const primaryName = options.primary ?? 'violet';
  const surfaceName = options.surface;
  const isDark = options.darkTheme ?? false;

  const primaryPalette = primaryName === 'noir' ? NOIR_PRIMARY : (ownEntry(PRIMARY_PALETTES, primaryName) ?? PRIMARY_PALETTES['violet']);

  const defaultSurface = isDark ? 'zinc' : 'slate';
  const surfacePalette = ownEntry(SURFACE_PALETTES, surfaceName ?? defaultSurface) ?? SURFACE_PALETTES['slate'];

  applyPreset(preset, root);
  applySurfacePalette(surfacePalette, root);
  applyPrimaryPalette(primaryPalette, isDark, root);

  if (isDark) {
    applyDarkSemantics(root);
  } else {
    applyLightSemantics(root);
  }

  if (preset.highlightVariant === 'solid') {
    setVar('--f-highlight-background', 'var(--f-primary-color)', root);
    setVar('--f-highlight-color', 'var(--f-primary-contrast-color)', root);
    setVar('--f-highlight-focus-background', 'var(--f-primary-hover-color)', root);
    setVar('--f-highlight-focus-color', 'var(--f-primary-contrast-color)', root);
  }

  if (preset.strongBorders) {
    if (isDark) {
      setVar('--f-form-field-border-color', 'var(--f-surface-600)', root);
      setVar('--f-form-field-hover-border-color', 'var(--f-surface-500)', root);
      setVar('--f-content-border-color', 'var(--f-surface-600)', root);
    } else {
      setVar('--f-form-field-border-color', 'var(--f-surface-400)', root);
      setVar('--f-form-field-hover-border-color', 'var(--f-surface-500)', root);
      setVar('--f-content-border-color', 'var(--f-surface-300)', root);
    }
  }
}

// ─── Bootstrap helper ──────────────────────────────────────────────────────────

export interface BootstrapPresetConfig {
  preset?: string;
  primary?: string;
  surface?: string | null;
  /** localStorage key holding a saved `{ preset, primary, surface, darkTheme }`; nothing is read without it. */
  storageKey?: string;
  isMemorable?: boolean;
}

export function buildBootstrapPreset(envConfig?: BootstrapPresetConfig): ApplyThemeOptions {
  const preset = (envConfig?.preset ?? 'Aura') as PresetName;
  const primary = envConfig?.primary ?? 'violet';
  const surface = envConfig?.surface ?? null;
  const storageKey = envConfig?.storageKey;

  if (storageKey && envConfig?.isMemorable !== false) {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as { preset?: string; primary?: string; surface?: string; darkTheme?: boolean };
        return {
          preset: (parsed.preset as PresetName) ?? preset,
          primary: parsed.primary ?? primary,
          surface: parsed.surface ?? surface,
          darkTheme: parsed.darkTheme ?? false,
        };
      }
    } catch { /* SSR or storage unavailable */ }
  }
  return { preset, primary, surface };
}

// ─── Re-export for convenience ─────────────────────────────────────────────────

export { PRIMARY_PALETTES, SURFACE_PALETTES, NOIR_PRIMARY };
export type { ColorPalette, SurfacePalette };
