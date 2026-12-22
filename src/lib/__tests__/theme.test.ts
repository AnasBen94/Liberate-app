import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' }, Appearance: { getColorScheme: () => 'dark', setColorScheme: () => {} } }));

const { resolveScheme, isThemeChoice, scheme } = await import('@/theme/mode');

describe('thème clair ou sombre', () => {
  it('suit le téléphone en Auto, et le choix sinon', () => {
    expect(resolveScheme('auto', 'dark')).toBe('dark');
    expect(resolveScheme('auto', 'light')).toBe('light');
    expect(resolveScheme('auto', null)).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });

  it('ignore un réglage enregistré abîmé', () => {
    expect(isThemeChoice('nuit')).toBe(false);
    expect(isThemeChoice(null)).toBe(false);
    expect(scheme).toBe('dark');
  });

  it('garde les fonds choisis par Anas et un texte lisible dessus, dans les deux thèmes', async () => {
    const { colors, domainHero, domainPastel, palettes } = await import('@/theme');
    expect(palettes.light.bg).toBe('#FFFFFF');
    expect(palettes.night.bg).toBe('#1D153A');
    expect(colors).toBe(palettes.night);
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    // Rien que du violet : quatre nuances, avec leur texte foncé ; en sombre, l'en-tête profond avec un texte clair.
    expect(domainPastel).toEqual({ corps: '#BDB2FB', esprit: '#AC8FF2', liens: '#D6BBFA', fun: '#E2D5FD' });
    for (const fond of Object.values(domainPastel)) expect(ratio(palettes.light.onPastel, fond), fond).toBeGreaterThanOrEqual(4.5);
    for (const fond of Object.values(domainHero)) expect(ratio(palettes.night.ink, fond), fond).toBeGreaterThanOrEqual(4.5);
    for (const [nom, c] of Object.entries(palettes)) {
      for (const fond of [c.bg, c.surface, c.field, c.brandSoft]) {
        for (const texte of [c.ink, c.muted, c.accent]) expect(ratio(texte, fond), `${nom} : ${texte} sur ${fond}`).toBeGreaterThanOrEqual(4.5);
      }
      for (const texte of [c.danger, c.success]) {
        for (const fond of [c.bg, c.surface]) expect(ratio(texte, fond), `${nom} : ${texte} sur ${fond}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(ratio(c.accentInk, c.brandSoft), nom).toBeGreaterThanOrEqual(4.5);
      expect(ratio(c.placeholder, c.surface), nom).toBeGreaterThanOrEqual(4.5);
      for (const fond of [c.dark, c.brand, c.brandLight, c.successFill]) expect(ratio(c.onBrand, fond), nom).toBeGreaterThanOrEqual(4.5);
    }
  });
});
