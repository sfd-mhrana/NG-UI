import { AURA_PRESET, LARA_PRESET, NORA_PRESET, PRESET_NAMES, PRESETS, ThemePreset } from './presets';

describe('presets', () => {
    it('should key PRESETS by each preset\'s own name and match PRESET_NAMES exactly', () => {
        for (const [key, preset] of Object.entries(PRESETS)) {
            expect(preset.name).toBe(key as ThemePreset['name']);
        }
        expect(new Set(Object.keys(PRESETS))).toEqual(new Set(PRESET_NAMES));
    });

    it('should map each named preset constant to its matching PRESETS entry', () => {
        expect(PRESETS['Aura']).toBe(AURA_PRESET);
        expect(PRESETS['Lara']).toBe(LARA_PRESET);
        expect(PRESETS['Nora']).toBe(NORA_PRESET);
    });

    it('should give every preset a complete selectButton token set', () => {
        const selectButtonKeys: (keyof ThemePreset['selectButton'])[] = [
            'background',
            'borderColor',
            'dividerColor',
            'padding',
            'itemColor',
            'itemHoverBackground',
            'checkedBackground',
            'checkedColor',
            'checkedShadow',
            'fontWeight',
            'itemBorderRadius',
        ];
        for (const preset of Object.values(PRESETS)) {
            for (const key of selectButtonKeys) {
                expect(preset.selectButton[key], `${preset.name}.selectButton.${key}`).toBeDefined();
            }
        }
    });

    it('should only use the tint or solid highlight variant', () => {
        for (const preset of Object.values(PRESETS)) {
            expect(['tint', 'solid'], preset.name).toContain(preset.highlightVariant);
        }
    });

    it('should mark Nora as the strong-borders / solid-highlight preset', () => {
        expect(NORA_PRESET.strongBorders).toBe(true);
        expect(NORA_PRESET.highlightVariant).toBe('solid');
        expect(AURA_PRESET.strongBorders).toBe(false);
        expect(LARA_PRESET.strongBorders).toBe(false);
    });

    it('should give every preset a complete structural token set', () => {
        const structuralKeys: (keyof ThemePreset)[] = [
            'sidebarBorderWidth',
            'sidebarRadius',
            'sidebarShadow',
            'topbarBorderWidth',
            'topbarShadow',
            'menuItemActiveRadius',
            'menuItemActiveBorderWidth',
            'signaturePrimary',
        ];
        for (const preset of Object.values(PRESETS)) {
            for (const key of structuralKeys) {
                expect(preset[key], `${preset.name}.${key}`).toBeDefined();
            }
        }
    });

    it('should give every length-valued token a unit', () => {
        const lengthKeys: (keyof ThemePreset)[] = [
            'radiusXs',
            'borderRadiusSm',
            'borderRadius',
            'borderRadiusLg',
            'borderRadiusXl',
            'radius3xl',
            'radius4xl',
            'borderWidth',
            'focusRingWidth',
            'focusRingOffset',
            'fieldPaddingX',
            'fieldPaddingY',
            'fieldBorderRadius',
            'buttonPaddingX',
            'buttonPaddingY',
            'buttonBorderRadius',
            'buttonLetterSpacing',
            'overlayBorderRadius',
            'cardBorderRadius',
            'sidebarBorderWidth',
            'sidebarRadius',
            'topbarBorderWidth',
            'menuItemActiveRadius',
            'menuItemActiveBorderWidth',
        ];
        for (const preset of Object.values(PRESETS)) {
            for (const key of lengthKeys) {
                expect(preset[key] as string, `${preset.name}.${key}`).toMatch(/^(-?[\d.]+(px|rem|em|%)|var\(--[\w-]+\))$/);
            }
        }
    });

    it('should give each preset a distinct signature primary color', () => {
        expect(AURA_PRESET.signaturePrimary).toBe('violet');
        expect(LARA_PRESET.signaturePrimary).toBe('blue');
        expect(NORA_PRESET.signaturePrimary).toBe('noir');
    });

    it('should give every pair of presets a visibly different shape and density', () => {
        const shapeKeys: (keyof ThemePreset)[] = [
            'borderRadiusSm',
            'borderRadius',
            'borderRadiusLg',
            'borderRadiusXl',
            'fieldBorderRadius',
            'buttonBorderRadius',
            'cardBorderRadius',
            'overlayBorderRadius',
        ];
        const densityKeys: (keyof ThemePreset)[] = [
            'fieldPaddingX',
            'fieldPaddingY',
            'buttonPaddingX',
            'buttonPaddingY',
            'buttonFontWeight',
        ];
        const presets = Object.values(PRESETS);
        for (let i = 0; i < presets.length; i++) {
            for (let j = i + 1; j < presets.length; j++) {
                const [a, b] = [presets[i], presets[j]];
                const context = `${a.name} vs ${b.name}`;
                expect(shapeKeys.some((k) => a[k] !== b[k]), `${context}: shape`).toBe(true);
                expect(densityKeys.some((k) => a[k] !== b[k]), `${context}: density`).toBe(true);
            }
        }
    });

    it('should list Aura first in PRESET_NAMES as the default', () => {
        expect(PRESET_NAMES[0]).toBe('Aura');
        expect(PRESET_NAMES.length).toBe(new Set(PRESET_NAMES).size);
    });

    it('should give every preset a non-empty value for every string token', () => {
        for (const preset of Object.values(PRESETS)) {
            for (const [key, value] of Object.entries(preset)) {
                if (typeof value === 'string') expect(value.trim().length, `${preset.name}.${key}`).toBeGreaterThan(0);
            }
            for (const [key, value] of Object.entries(preset.selectButton)) {
                expect(value.trim().length, `${preset.name}.selectButton.${key}`).toBeGreaterThan(0);
            }
        }
    });

    it('should use a known focus ring style for every preset', () => {
        for (const preset of Object.values(PRESETS)) {
            expect(['solid', 'dashed', 'dotted', 'double', 'none'], preset.name).toContain(preset.focusRingStyle);
        }
    });

    it('should use a signature primary that the applier can resolve', async () => {
        const { PRIMARY_PALETTES } = await import('./palettes');
        for (const preset of Object.values(PRESETS)) {
            expect(preset.signaturePrimary === 'noir' || Object.hasOwn(PRIMARY_PALETTES, preset.signaturePrimary), preset.name).toBe(true);
        }
    });
});
