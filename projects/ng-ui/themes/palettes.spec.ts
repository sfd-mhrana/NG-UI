import { ColorShade, NOIR_PRIMARY, PRIMARY_PALETTES, SURFACE_PALETTES } from './palettes';

const SHADES: ColorShade[] = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

describe('palettes', () => {
    it('should define every shade as a 6-digit hex color for each primary palette', () => {
        for (const [name, palette] of Object.entries(PRIMARY_PALETTES)) {
            for (const shade of SHADES) {
                expect(palette[shade], `${name}.${shade}`).toMatch(HEX_COLOR);
            }
        }
    });

    it('should define every shade plus the 0 (pure white) shade for each surface palette', () => {
        for (const [name, palette] of Object.entries(SURFACE_PALETTES)) {
            expect(palette[0], `${name}.0`).toBe('#ffffff');
            for (const shade of SHADES) {
                expect(palette[shade], `${name}.${shade}`).toMatch(HEX_COLOR);
            }
        }
    });

    it('should include the well-known Tailwind primary color names', () => {
        const expectedNames = ['emerald', 'green', 'blue', 'indigo', 'violet', 'purple', 'rose'];
        for (const name of expectedNames) {
            expect(PRIMARY_PALETTES[name], name).toBeDefined();
        }
    });

    it('should include the well-known surface color names', () => {
        const expectedNames = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'soho', 'viva', 'ocean'];
        for (const name of expectedNames) {
            expect(SURFACE_PALETTES[name], name).toBeDefined();
        }
    });

    it('should define the noir primary palette entirely in terms of surface CSS variables', () => {
        for (const shade of SHADES) {
            expect(NOIR_PRIMARY[shade]).toBe(`var(--f-surface-${shade})`);
        }
    });

    it('should use lowercase palette keys so lookups by configurator value are stable', () => {
        for (const name of [...Object.keys(PRIMARY_PALETTES), ...Object.keys(SURFACE_PALETTES)]) {
            expect(name).toBe(name.toLowerCase());
        }
    });

    it('should not register noir as a regular primary palette', () => {
        expect(Object.hasOwn(PRIMARY_PALETTES, 'noir')).toBe(false);
    });

    it('should order every palette from lightest to darkest', () => {
        const luminance = (hex: string) => {
            const n = parseInt(hex.slice(1), 16);
            return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 0xff) + 0.0722 * (n & 0xff);
        };
        for (const [name, palette] of [...Object.entries(PRIMARY_PALETTES), ...Object.entries(SURFACE_PALETTES)]) {
            for (let i = 1; i < SHADES.length; i++) {
                expect(luminance(palette[SHADES[i]]), `${name}.${SHADES[i]}`).toBeLessThanOrEqual(luminance(palette[SHADES[i - 1]]));
            }
        }
    });

    it('should provide the slate and zinc surfaces the applier falls back to', () => {
        expect(SURFACE_PALETTES['slate']).toBeDefined();
        expect(SURFACE_PALETTES['zinc']).toBeDefined();
        expect(PRIMARY_PALETTES['violet']).toBeDefined();
    });
});
