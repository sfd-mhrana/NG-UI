import { applyPrimaryPalette, applySurfacePalette, applyLightSemantics, applyDarkSemantics, applyPreset, applyTheme, buildBootstrapPreset, getAppliedTheme } from './applier';
import { PRIMARY_PALETTES, SURFACE_PALETTES, NOIR_PRIMARY } from './palettes';
import { PRESETS } from './presets';

describe('applier', () => {
    let root: HTMLElement;

    beforeEach(() => {
        root = document.createElement('div');
    });

    it('should apply all primary shade variables from the palette', () => {
        applyPrimaryPalette(PRIMARY_PALETTES['emerald'], false, root);
        expect(root.style.getPropertyValue('--f-primary-500')).toBe('#10b981');
        expect(root.style.getPropertyValue('--f-primary-950')).toBe('#022c22');
    });

    it('should set light-mode primary semantic colors when not dark', () => {
        applyPrimaryPalette(PRIMARY_PALETTES['emerald'], false, root);
        expect(root.style.getPropertyValue('--f-primary-color')).toBe('var(--f-primary-500)');
    });

    it('should set dark-mode primary semantic colors when dark', () => {
        applyPrimaryPalette(PRIMARY_PALETTES['emerald'], true, root);
        expect(root.style.getPropertyValue('--f-primary-color')).toBe('var(--f-primary-400)');
    });

    it('should use inverted surface-based semantics for the noir palette', () => {
        applyPrimaryPalette(NOIR_PRIMARY, false, root);
        expect(root.style.getPropertyValue('--f-primary-color')).toBe('var(--f-surface-950)');
        applyPrimaryPalette(NOIR_PRIMARY, true, root);
        expect(root.style.getPropertyValue('--f-primary-color')).toBe('var(--f-surface-50)');
    });

    it('should mark the root while a neutral primary is active, and unmark it after', () => {
        applyPrimaryPalette(NOIR_PRIMARY, false, root);
        expect(root.classList.contains('f-primary-noir')).toBe(true);
        applyPrimaryPalette(PRIMARY_PALETTES['emerald'], false, root);
        expect(root.classList.contains('f-primary-noir')).toBe(false);
    });

    it('should apply surface shade variables including the 0 shade', () => {
        applySurfacePalette(SURFACE_PALETTES['slate'], root);
        expect(root.style.getPropertyValue('--f-surface-0')).toBe(SURFACE_PALETTES['slate'][0]);
        expect(root.style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['slate']['500']);
    });

    it('should apply light semantic tokens', () => {
        applyLightSemantics(root);
        expect(root.style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-0)');
    });

    it('should apply dark semantic tokens', () => {
        applyDarkSemantics(root);
        expect(root.style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-900)');
    });

    it('should apply preset design tokens like border radius and shadows', () => {
        applyPreset(PRESETS['Aura'], root);
        expect(root.style.getPropertyValue('--f-content-border-radius')).toBe(PRESETS['Aura'].borderRadius);
        expect(root.style.getPropertyValue('--f-shadow')).toBe(PRESETS['Aura'].shadow);
    });

    it('should apply preset structural tokens for sidebar, topbar, and active menu items', () => {
        applyPreset(PRESETS['Nora'], root);
        expect(root.style.getPropertyValue('--f-sidebar-border-width')).toBe(PRESETS['Nora'].sidebarBorderWidth);
        expect(root.style.getPropertyValue('--f-sidebar-radius')).toBe(PRESETS['Nora'].sidebarRadius);
        expect(root.style.getPropertyValue('--f-sidebar-shadow')).toBe(PRESETS['Nora'].sidebarShadow);
        expect(root.style.getPropertyValue('--f-topbar-border-width')).toBe(PRESETS['Nora'].topbarBorderWidth);
        expect(root.style.getPropertyValue('--f-topbar-shadow')).toBe(PRESETS['Nora'].topbarShadow);
        expect(root.style.getPropertyValue('--f-menuitem-active-radius')).toBe(PRESETS['Nora'].menuItemActiveRadius);
        expect(root.style.getPropertyValue('--f-menuitem-active-border-width')).toBe(PRESETS['Nora'].menuItemActiveBorderWidth);
    });

    it('applyTheme should compose preset + surface + primary + light semantics for a light theme', () => {
        applyTheme({ preset: 'Aura', primary: 'emerald', darkTheme: false }, root);
        expect(root.style.getPropertyValue('--f-primary-500')).toBe('#10b981');
        expect(root.style.getPropertyValue('--f-surface-0')).toBe(SURFACE_PALETTES['slate'][0]);
        expect(root.style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-0)');
    });

    it('applyTheme should default surface to zinc in dark mode', () => {
        applyTheme({ preset: 'Aura', primary: 'emerald', darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-surface-0')).toBe(SURFACE_PALETTES['zinc'][0]);
        expect(root.style.getPropertyValue('--f-content-background')).toBe('var(--f-surface-900)');
    });

    it('applyTheme should fall back to violet primary and Aura preset when unspecified', () => {
        applyTheme({}, root);
        expect(root.style.getPropertyValue('--f-primary-500')).toBe(PRIMARY_PALETTES['violet']['500']);
    });

    it('should remember the last applied theme so a dark-mode flip can rebuild it', () => {
        applyTheme({ preset: 'Nora', primary: 'noir', surface: 'zinc', darkTheme: false }, root);
        expect(getAppliedTheme()).toEqual({ preset: 'Nora', primary: 'noir', surface: 'zinc', darkTheme: false });

        applyTheme({ ...getAppliedTheme(), darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-border-radius-md')).toBe(PRESETS['Nora'].borderRadius);
        expect(root.style.getPropertyValue('--f-primary-color')).toBe('var(--f-surface-50)');
    });

    it('applyTheme should apply solid highlight variant overrides for presets that request it', () => {
        const solidPresetName = Object.keys(PRESETS).find((name) => PRESETS[name as keyof typeof PRESETS].highlightVariant === 'solid');
        if (solidPresetName) {
            applyTheme({ preset: solidPresetName as never }, root);
            expect(root.style.getPropertyValue('--f-highlight-background')).toBe('var(--f-primary-color)');
        }
    });

    it('applyTheme should apply solid highlight overrides for Nora', () => {
        applyTheme({ preset: 'Nora' }, root);
        expect(root.style.getPropertyValue('--f-highlight-background')).toBe('var(--f-primary-color)');
        expect(root.style.getPropertyValue('--f-highlight-color')).toBe('var(--f-primary-contrast-color)');
        expect(root.style.getPropertyValue('--f-highlight-focus-background')).toBe('var(--f-primary-hover-color)');
        expect(root.style.getPropertyValue('--f-highlight-focus-color')).toBe('var(--f-primary-contrast-color)');
    });

    it('applyTheme should keep the tint highlight for tint presets', () => {
        applyTheme({ preset: 'Aura' }, root);
        expect(root.style.getPropertyValue('--f-highlight-background')).toBe('var(--f-primary-50)');
        applyTheme({ preset: 'Aura', darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-highlight-background')).toContain('color-mix');
    });

    it('applyTheme should strengthen borders for strong-border presets in light mode', () => {
        applyTheme({ preset: 'Nora', darkTheme: false }, root);
        expect(root.style.getPropertyValue('--f-form-field-border-color')).toBe('var(--f-surface-400)');
        expect(root.style.getPropertyValue('--f-form-field-hover-border-color')).toBe('var(--f-surface-500)');
        expect(root.style.getPropertyValue('--f-content-border-color')).toBe('var(--f-surface-300)');
    });

    it('applyTheme should strengthen borders for strong-border presets in dark mode', () => {
        applyTheme({ preset: 'Nora', darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-form-field-border-color')).toBe('var(--f-surface-600)');
        expect(root.style.getPropertyValue('--f-form-field-hover-border-color')).toBe('var(--f-surface-500)');
        expect(root.style.getPropertyValue('--f-content-border-color')).toBe('var(--f-surface-600)');
    });

    it('applyTheme should leave the regular border tokens for non-strong presets', () => {
        applyTheme({ preset: 'Lara', darkTheme: false }, root);
        expect(root.style.getPropertyValue('--f-form-field-border-color')).toBe('var(--f-surface-300)');
        applyTheme({ preset: 'Lara', darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-form-field-border-color')).toBe('var(--f-surface-700)');
    });

    it('applyTheme should fall back to the Aura preset for an unknown preset name', () => {
        applyTheme({ preset: 'Bogus' as never }, root);
        expect(root.dataset['fPreset']).toBe('Aura');
        expect(root.style.getPropertyValue('--f-content-border-radius')).toBe(PRESETS['Aura'].borderRadius);
    });

    it('applyTheme should fall back to violet for an unknown primary palette', () => {
        applyTheme({ primary: 'not-a-colour' }, root);
        expect(root.style.getPropertyValue('--f-primary-500')).toBe(PRIMARY_PALETTES['violet']['500']);
    });

    it('applyTheme should fall back to slate for an unknown surface palette, even in dark mode', () => {
        applyTheme({ surface: 'not-a-surface', darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['slate']['500']);
    });

    it('applyTheme should treat a null surface as the mode default', () => {
        applyTheme({ surface: null }, root);
        expect(root.style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['slate']['500']);
        applyTheme({ surface: null, darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['zinc']['500']);
    });

    it('applyTheme should honour an explicit surface over the dark-mode default', () => {
        applyTheme({ surface: 'stone', darkTheme: true }, root);
        expect(root.style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['stone']['500']);
    });

    it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])('applyTheme should not crash on the prototype key %s', (name) => {
        expect(() => applyTheme({ preset: name as never, primary: name, surface: name }, root)).not.toThrow();
        expect(root.dataset['fPreset']).toBe('Aura');
        expect(root.style.getPropertyValue('--f-primary-500')).toBe(PRIMARY_PALETTES['violet']['500']);
        expect(root.style.getPropertyValue('--f-surface-500')).toBe(SURFACE_PALETTES['slate']['500']);
    });

    it('applyTheme should apply the noir primary as surface-relative variables', () => {
        applyTheme({ primary: 'noir' }, root);
        expect(root.style.getPropertyValue('--f-primary-500')).toBe('var(--f-surface-500)');
        expect(root.classList.contains('f-primary-noir')).toBe(true);
    });

    it('applyTheme should write to document.documentElement when no root is given', () => {
        const html = document.documentElement;
        applyTheme({ preset: 'Lara', primary: 'blue' });
        expect(html.style.getPropertyValue('--f-primary-500')).toBe(PRIMARY_PALETTES['blue']['500']);
        expect(html.dataset['fPreset']).toBe('Lara');
        html.removeAttribute('style');
        html.removeAttribute('data-f-preset');
        html.classList.remove('f-primary-noir');
    });

    it('applyTheme should be idempotent across preset switches', () => {
        applyTheme({ preset: 'Nora' }, root);
        applyTheme({ preset: 'Aura' }, root);
        expect(root.dataset['fPreset']).toBe('Aura');
        expect(root.style.getPropertyValue('--f-highlight-background')).toBe('var(--f-primary-50)');
        expect(root.style.getPropertyValue('--f-form-field-border-color')).toBe('var(--f-surface-300)');
    });

    it('getAppliedTheme should return a copy that cannot mutate the remembered options', () => {
        applyTheme({ preset: 'Lara', primary: 'blue' }, root);
        const snapshot = getAppliedTheme();
        snapshot.preset = 'Nora';
        expect(getAppliedTheme().preset).toBe('Lara');
    });

    it('applyTheme should snapshot options so later caller mutations are not remembered', () => {
        const opts = { preset: 'Lara' as const, primary: 'blue' };
        applyTheme(opts, root);
        opts.primary = 'rose';
        expect(getAppliedTheme().primary).toBe('blue');
    });

    it('applyPreset should publish every selectButton token and the preset name', () => {
        const p = PRESETS['Lara'];
        applyPreset(p, root);
        expect(root.style.getPropertyValue('--f-selectbutton-background')).toBe(p.selectButton.background);
        expect(root.style.getPropertyValue('--f-selectbutton-item-border-radius')).toBe(p.selectButton.itemBorderRadius);
        expect(root.style.getPropertyValue('--f-button-padding-x')).toBe(p.buttonPaddingX);
        expect(root.style.getPropertyValue('--f-field-padding-y')).toBe(p.fieldPaddingY);
        expect(root.style.getPropertyValue('--f-radius-4xl')).toBe(p.radius4xl);
        expect(root.style.getPropertyValue('--f-focus-ring-color')).toBe('var(--f-primary-color)');
        expect(root.style.getPropertyValue('--f-focus-ring-shadow')).toBe('none');
        expect(root.dataset['fPreset']).toBe('Lara');
    });

    it('applyPrimaryPalette should set the dark noir semantics', () => {
        applyPrimaryPalette(NOIR_PRIMARY, true, root);
        expect(root.style.getPropertyValue('--f-primary-hover-color')).toBe('var(--f-surface-200)');
        expect(root.style.getPropertyValue('--f-primary-active-color')).toBe('var(--f-surface-300)');
        expect(root.style.getPropertyValue('--f-primary-contrast-color')).toBe('var(--f-surface-950)');
    });

    it('applyPrimaryPalette should set full light and dark semantic sets for coloured palettes', () => {
        applyPrimaryPalette(PRIMARY_PALETTES['blue'], false, root);
        expect(root.style.getPropertyValue('--f-primary-hover-color')).toBe('var(--f-primary-600)');
        expect(root.style.getPropertyValue('--f-primary-active-color')).toBe('var(--f-primary-700)');
        expect(root.style.getPropertyValue('--f-primary-contrast-color')).toBe('#ffffff');
        applyPrimaryPalette(PRIMARY_PALETTES['blue'], true, root);
        expect(root.style.getPropertyValue('--f-primary-hover-color')).toBe('var(--f-primary-300)');
        expect(root.style.getPropertyValue('--f-primary-active-color')).toBe('var(--f-primary-200)');
        expect(root.style.getPropertyValue('--f-primary-contrast-color')).toBe('var(--f-surface-900)');
    });

    it('applyLightSemantics and applyDarkSemantics should overwrite each other completely', () => {
        applyDarkSemantics(root);
        applyLightSemantics(root);
        expect(root.style.getPropertyValue('--f-mask-background')).toBe('rgba(0,0,0,0.4)');
        expect(root.style.getPropertyValue('--f-track-background')).toBe('var(--f-surface-100)');
        applyDarkSemantics(root);
        expect(root.style.getPropertyValue('--f-mask-background')).toBe('rgba(0,0,0,0.6)');
        expect(root.style.getPropertyValue('--f-track-background')).toBe('var(--f-surface-950)');
    });

    describe('buildBootstrapPreset', () => {
        const KEY = 'app.theme';

        afterEach(() => {
            localStorage.removeItem(KEY);
            vi.restoreAllMocks();
        });

        it('should return hardcoded defaults with no config and nothing stored', () => {
            expect(buildBootstrapPreset()).toEqual({ preset: 'Aura', primary: 'violet', surface: null });
        });

        it('should not read storage when no storageKey is given', () => {
            localStorage.setItem(KEY, JSON.stringify({ preset: 'Nora' }));
            expect(buildBootstrapPreset({ preset: 'Lara' }).preset).toBe('Lara');
            expect(buildBootstrapPreset().preset).toBe('Aura');
        });

        it('should read only the given storageKey', () => {
            localStorage.setItem('other.key', JSON.stringify({ preset: 'Nora' }));
            expect(buildBootstrapPreset({ storageKey: KEY }).preset).toBe('Aura');
            localStorage.removeItem('other.key');
        });

        it('should prefer stored values when memorable', () => {
            localStorage.setItem(KEY, JSON.stringify({ preset: 'Nora', primary: 'rose', surface: 'zinc', darkTheme: true }));
            expect(buildBootstrapPreset({ preset: 'Lara', primary: 'blue', storageKey: KEY })).toEqual({
                preset: 'Nora', primary: 'rose', surface: 'zinc', darkTheme: true,
            });
        });

        it('should fill missing stored fields from envConfig and default darkTheme to false', () => {
            localStorage.setItem(KEY, JSON.stringify({ primary: 'rose' }));
            expect(buildBootstrapPreset({ preset: 'Lara', surface: 'gray', storageKey: KEY })).toEqual({
                preset: 'Lara', primary: 'rose', surface: 'gray', darkTheme: false,
            });
        });

        it('should ignore stored values when isMemorable is false', () => {
            localStorage.setItem(KEY, JSON.stringify({ preset: 'Nora' }));
            expect(buildBootstrapPreset({ storageKey: KEY, isMemorable: false }).preset).toBe('Aura');
        });

        it('should read storage when isMemorable is undefined or true', () => {
            localStorage.setItem(KEY, JSON.stringify({ preset: 'Nora' }));
            expect(buildBootstrapPreset({ storageKey: KEY }).preset).toBe('Nora');
            expect(buildBootstrapPreset({ storageKey: KEY, isMemorable: true }).preset).toBe('Nora');
        });

        it('should fall back to defaults when the stored JSON is corrupt', () => {
            localStorage.setItem(KEY, '{not json');
            expect(buildBootstrapPreset({ primary: 'teal', storageKey: KEY })).toEqual({ preset: 'Aura', primary: 'teal', surface: null });
        });

        it('should fall back to defaults when the stored JSON is the literal null', () => {
            localStorage.setItem(KEY, 'null');
            expect(buildBootstrapPreset({ storageKey: KEY })).toEqual({ preset: 'Aura', primary: 'violet', surface: null });
        });

        it('should fall back to defaults when an empty string is stored', () => {
            localStorage.setItem(KEY, '');
            expect(buildBootstrapPreset({ storageKey: KEY })).toEqual({ preset: 'Aura', primary: 'violet', surface: null });
        });

        it('should fall back to defaults when storage access throws', () => {
            vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
            expect(buildBootstrapPreset({ preset: 'Lara', storageKey: KEY })).toEqual({ preset: 'Lara', primary: 'violet', surface: null });
        });

        it('should treat a null envConfig surface as null', () => {
            expect(buildBootstrapPreset({ surface: null, isMemorable: false }).surface).toBeNull();
        });
    });
});
