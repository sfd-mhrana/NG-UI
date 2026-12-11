export type PresetName = 'Aura' | 'Lara' | 'Nora';

export interface SelectButtonTokens {
  background: string;
  borderColor: string;
  dividerColor: string;
  padding: string;
  itemColor: string;
  itemHoverBackground: string;
  checkedBackground: string;
  checkedColor: string;
  checkedShadow: string;
  fontWeight: string;
  itemBorderRadius: string;
}

export interface ThemePreset {
  name: PresetName;

  /* ── Radius scale ──────────────────────────────────────────────────────────
     `borderRadius*` are the semantic steps the layout SCSS reads. `radiusXs` /
     `radius3xl` / `radius4xl` only exist to complete Tailwind's rounded-* scale,
     whose far ends would otherwise keep Tailwind's fixed defaults and stay the
     same shape in every preset. */
  radiusXs: string;
  borderRadiusSm: string;
  borderRadius: string;
  borderRadiusLg: string;
  borderRadiusXl: string;
  radius3xl: string;
  radius4xl: string;

  /* Width of every `border` utility in the app — published as Tailwind's
     --default-border-width, so a preset can thicken the whole UI's linework. */
  borderWidth: string;

  shadowSm: string;
  shadow: string;
  shadowLg: string;
  shadowXl: string;
  shadow2xl: string;
  transitionDuration: string;
  focusRingWidth: string;
  focusRingStyle: string;
  focusRingOffset: string;
  highlightVariant: 'tint' | 'solid';
  strongBorders: boolean;

  /* ── Control density ───────────────────────────────────────────────────────
     Form fields and buttons size themselves from these instead of hard-coded
     Tailwind padding, which is what lets a preset change how airy or how dense
     the UI reads — the single most legible difference between design languages.
     The small / large steps are derived from these in the theme's utilities. */
  fieldPaddingX: string;
  fieldPaddingY: string;
  fieldBorderRadius: string;
  fieldFontWeight: string;

  buttonPaddingX: string;
  buttonPaddingY: string;
  buttonBorderRadius: string;
  buttonFontWeight: string;
  buttonLetterSpacing: string;

  /* Panels that float above the page — dropdowns, popovers, dialogs. */
  overlayBorderRadius: string;
  overlayShadow: string;

  selectButton: SelectButtonTokens;
  cardBorderRadius: string;
  cardPadding: string;
  cardGap: string;
  cardShadow: string;
  sidebarBorderWidth: string;
  sidebarRadius: string;
  sidebarShadow: string;
  topbarBorderWidth: string;
  topbarShadow: string;
  menuItemActiveRadius: string;
  menuItemActiveBorderWidth: string;
  /** Default primary palette applied when the user switches to this preset. */
  signaturePrimary: string;
}

/* Aura — soft and elevated. Rounded controls, compact rows, diffuse shadows
   carrying the elevation, hairline borders. This is the app's default look, so
   its values are the ones every other preset is a departure from. */
export const AURA_PRESET: ThemePreset = {
  name: 'Aura',
  radiusXs: '2px',
  borderRadiusSm: '4px',
  borderRadius: '6px',
  borderRadiusLg: '8px',
  borderRadiusXl: '12px',
  radius3xl: '16px',
  radius4xl: '20px',
  borderWidth: '1px',
  shadowSm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  shadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  shadowLg: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  shadowXl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  shadow2xl: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  transitionDuration: '0.2s',
  focusRingWidth: '1px',
  focusRingStyle: 'solid',
  focusRingOffset: '2px',
  highlightVariant: 'tint',
  strongBorders: false,
  fieldPaddingX: '0.75rem',
  fieldPaddingY: '0.5rem',
  fieldBorderRadius: '6px',
  fieldFontWeight: '400',
  buttonPaddingX: '1rem',
  buttonPaddingY: '0.5rem',
  buttonBorderRadius: '6px',
  buttonFontWeight: '500',
  buttonLetterSpacing: '0em',
  overlayBorderRadius: '6px',
  overlayShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  selectButton: {
    background: 'var(--f-track-background)',
    borderColor: 'transparent',
    dividerColor: 'transparent',
    padding: '3px',
    itemColor: 'var(--f-text-muted-color)',
    itemHoverBackground: 'transparent',
    checkedBackground: 'var(--f-track-item-background)',
    checkedColor: 'var(--f-text-color)',
    checkedShadow: '0px 1px 2px 0px rgba(0,0,0,0.02), 0px 1px 2px 0px rgba(0,0,0,0.04)',
    fontWeight: '500',
    itemBorderRadius: 'calc(var(--f-border-radius-md) - 3px)',
  },
  cardBorderRadius: '12px',
  cardPadding: '1.25rem',
  cardGap: '0.5rem',
  cardShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
  sidebarBorderWidth: '0px',
  sidebarRadius: 'var(--f-border-radius-xl)',
  sidebarShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  topbarBorderWidth: '0px',
  topbarShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  menuItemActiveRadius: '9999px',
  menuItemActiveBorderWidth: '0px',
  signaturePrimary: 'violet',
};

/* Lara — structural and flat. Corners tighten, rows grow noticeably taller,
   shadows all but disappear and separation comes from linework instead, and type
   thickens. Switching from Aura should read as a different product, not a
   different accent colour. */
export const LARA_PRESET: ThemePreset = {
  name: 'Lara',
  radiusXs: '2px',
  borderRadiusSm: '3px',
  borderRadius: '4px',
  borderRadiusLg: '6px',
  borderRadiusXl: '8px',
  radius3xl: '10px',
  radius4xl: '12px',
  borderWidth: '1px',
  shadowSm: '0 1px 1px 0 rgba(0, 0, 0, 0.04)',
  shadow: '0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  shadowLg: '0 2px 6px -1px rgba(0, 0, 0, 0.08)',
  shadowXl: '0 6px 14px -6px rgba(0, 0, 0, 0.12)',
  shadow2xl: '0 10px 24px -10px rgba(0, 0, 0, 0.18)',
  transitionDuration: '0.15s',
  focusRingWidth: '2px',
  focusRingStyle: 'solid',
  focusRingOffset: '0px',
  highlightVariant: 'tint',
  strongBorders: false,
  fieldPaddingX: '0.875rem',
  fieldPaddingY: '0.75rem',
  fieldBorderRadius: '4px',
  fieldFontWeight: '500',
  buttonPaddingX: '1.125rem',
  buttonPaddingY: '0.75rem',
  buttonBorderRadius: '4px',
  buttonFontWeight: '600',
  buttonLetterSpacing: '0em',
  overlayBorderRadius: '4px',
  overlayShadow: '0 6px 14px -6px rgba(0, 0, 0, 0.12)',
  selectButton: {
    background: 'var(--f-form-field-background)',
    borderColor: 'var(--f-form-field-border-color)',
    dividerColor: 'var(--f-form-field-border-color)',
    padding: '0px',
    itemColor: 'var(--f-text-muted-color)',
    itemHoverBackground: 'var(--f-content-hover-background)',
    checkedBackground: 'var(--f-highlight-background)',
    checkedColor: 'var(--f-highlight-color)',
    checkedShadow: 'none',
    fontWeight: '600',
    itemBorderRadius: '0px',
  },
  cardBorderRadius: '6px',
  cardPadding: '1.5rem',
  cardGap: '0.75rem',
  cardShadow: '0 0 #0000',
  sidebarBorderWidth: '1px',
  sidebarRadius: '0px',
  sidebarShadow: 'none',
  topbarBorderWidth: '1px',
  topbarShadow: 'none',
  menuItemActiveRadius: 'var(--f-border-radius-sm)',
  menuItemActiveBorderWidth: '3px',
  signaturePrimary: 'blue',
};

/* Nora — sharp and brutalist. Every corner squared, every line doubled, motion
   removed, selection painted solid rather than tinted, and type at its heaviest.
   Only overlays keep a shadow, so a dropdown still separates from the page. */
export const NORA_PRESET: ThemePreset = {
  name: 'Nora',
  radiusXs: '0px',
  borderRadiusSm: '0px',
  borderRadius: '0px',
  borderRadiusLg: '0px',
  borderRadiusXl: '0px',
  radius3xl: '0px',
  radius4xl: '0px',
  borderWidth: '2px',
  shadowSm: '0 0 #0000',
  shadow: '0 0 #0000',
  shadowLg: '0 8px 16px -8px rgb(0 0 0 / 0.25)',
  shadowXl: '0 12px 24px -12px rgb(0 0 0 / 0.3)',
  shadow2xl: '0 16px 32px -16px rgb(0 0 0 / 0.35)',
  transitionDuration: '0s',
  focusRingWidth: '2px',
  focusRingStyle: 'solid',
  focusRingOffset: '-1px',
  highlightVariant: 'solid',
  strongBorders: true,
  fieldPaddingX: '0.75rem',
  fieldPaddingY: '0.5rem',
  fieldBorderRadius: '0px',
  fieldFontWeight: '500',
  buttonPaddingX: '1rem',
  buttonPaddingY: '0.5rem',
  buttonBorderRadius: '0px',
  buttonFontWeight: '700',
  buttonLetterSpacing: '0.025em',
  overlayBorderRadius: '0px',
  overlayShadow: '0 8px 16px -8px rgb(0 0 0 / 0.25)',
  selectButton: {
    background: 'var(--f-form-field-background)',
    borderColor: 'var(--f-form-field-border-color)',
    dividerColor: 'var(--f-form-field-border-color)',
    padding: '0px',
    itemColor: 'var(--f-text-muted-color)',
    itemHoverBackground: 'var(--f-content-hover-background)',
    checkedBackground: 'var(--f-primary-color)',
    checkedColor: 'var(--f-primary-contrast-color)',
    checkedShadow: 'none',
    fontWeight: '700',
    itemBorderRadius: '0px',
  },
  cardBorderRadius: '0px',
  cardPadding: '1.25rem',
  cardGap: '0.5rem',
  cardShadow: '0 0 #0000',
  sidebarBorderWidth: '2px',
  sidebarRadius: '0px',
  sidebarShadow: 'none',
  topbarBorderWidth: '2px',
  topbarShadow: 'none',
  menuItemActiveRadius: '0px',
  menuItemActiveBorderWidth: '0px',
  signaturePrimary: 'noir',
};

export const PRESETS: Record<PresetName, ThemePreset> = {
  Aura: AURA_PRESET,
  Lara: LARA_PRESET,
  Nora: NORA_PRESET,
};

export const PRESET_NAMES: PresetName[] = ['Aura', 'Lara', 'Nora'];
