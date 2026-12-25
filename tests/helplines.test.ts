import { describe, expect, it } from 'vitest';
import {
  formatHelplineFooterHtml,
  HELPLINES_BY_COUNTRY,
  INTERNATIONAL_FALLBACK,
  resolveLocalHelpline,
} from '../src/core/helplines.ts';

describe('Local privacy-preserving helpline resolution & footer rendering', () => {
  it('resolves country from IANA timeZone first across all 21 supported countries', () => {
    const timezoneSamples: Array<[string, string]> = [
      ['America/New_York', 'US'],
      ['Europe/London', 'GB'],
      ['America/Toronto', 'CA'],
      ['Australia/Sydney', 'AU'],
      ['Pacific/Auckland', 'NZ'],
      ['Europe/Dublin', 'IE'],
      ['Europe/Warsaw', 'PL'],
      ['Europe/Berlin', 'DE'],
      ['Europe/Paris', 'FR'],
      ['Europe/Madrid', 'ES'],
      ['Europe/Amsterdam', 'NL'],
      ['Europe/Stockholm', 'SE'],
      ['Europe/Oslo', 'NO'],
      ['Europe/Copenhagen', 'DK'],
      ['Europe/Helsinki', 'FI'],
      ['Europe/Rome', 'IT'],
      ['Europe/Vienna', 'AT'],
      ['Europe/Zurich', 'CH'],
      ['Europe/Brussels', 'BE'],
      ['Europe/Lisbon', 'PT'],
      ['Europe/Prague', 'CZ'],
    ];

    for (const [tz, expectedCode] of timezoneSamples) {
      const resolved = resolveLocalHelpline(tz, ['en-US']);
      expect(resolved.countryCode).toBe(expectedCode);
      expect(resolved.organization.length).toBeGreaterThan(3);
      expect(resolved.phone).toBeTruthy();
      expect(resolved.url).toMatch(/^https:\/\//);
    }
  });

  it('falls back to navigator.languages region tags when timeZone is unknown or missing', () => {
    expect(resolveLocalHelpline('UTC', ['en-GB', 'en']).countryCode).toBe('GB');
    expect(resolveLocalHelpline(undefined, ['fr-CA']).countryCode).toBe('CA');
    expect(resolveLocalHelpline('Etc/Unknown', ['en-NZ']).countryCode).toBe('NZ');
    expect(resolveLocalHelpline(undefined, ['es-ES']).countryCode).toBe('ES');
    expect(resolveLocalHelpline(undefined, ['de-AT']).countryCode).toBe('AT');
    expect(resolveLocalHelpline(undefined, ['de-CH']).countryCode).toBe('CH');
    expect(resolveLocalHelpline(undefined, ['nl-BE']).countryCode).toBe('BE');
    expect(resolveLocalHelpline(undefined, ['pt-PT']).countryCode).toBe('PT');
    expect(resolveLocalHelpline(undefined, ['pl']).countryCode).toBe('PL');
    expect(resolveLocalHelpline(undefined, ['cs']).countryCode).toBe('CZ');
    expect(resolveLocalHelpline(undefined, ['sv']).countryCode).toBe('SE');
  });

  it('returns the universal international fallback when neither timeZone nor languages match', () => {
    expect(resolveLocalHelpline('UTC', ['en'])).toEqual(INTERNATIONAL_FALLBACK);
    expect(resolveLocalHelpline(undefined, [])).toEqual(INTERNATIONAL_FALLBACK);
    expect(resolveLocalHelpline('Antarctica/McMurdo', ['xx-YY'])).toEqual(INTERNATIONAL_FALLBACK);
  });

  it('renders accurate country-specific footer HTML with tel: link, website, and Other countries link', () => {
    for (const info of Object.values(HELPLINES_BY_COUNTRY)) {
      const html = formatHelplineFooterHtml(info);
      expect(html).toContain(info.organization);
      expect(html).toContain(`(${info.countryName})`);
      expect(html).toContain(`href="tel:${info.phone!.replace(/[^+\d]/g, '')}"`);
      expect(html).toContain(`href="${info.url}"`);
      expect(html).toContain('Other countries');
      expect(html).toContain(INTERNATIONAL_FALLBACK.url);
    }

    const fallbackHtml = formatHelplineFooterHtml(INTERNATIONAL_FALLBACK);
    expect(fallbackHtml).toContain(INTERNATIONAL_FALLBACK.organization);
    expect(fallbackHtml).toContain(INTERNATIONAL_FALLBACK.url);
    expect(fallbackHtml).not.toContain('Other countries');
  });
});
