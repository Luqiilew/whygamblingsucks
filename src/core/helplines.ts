export interface HelplineInfo {
  countryCode: string;
  countryName: string;
  organization: string;
  phone?: string;
  url: string;
}

export const INTERNATIONAL_FALLBACK: HelplineInfo = {
  countryCode: 'INTL',
  countryName: 'International',
  organization: 'Find A Helpline (Free & Confidential Support)',
  url: 'https://findahelpline.com',
};

export const HELPLINES_BY_COUNTRY: Record<string, HelplineInfo> = {
  US: {
    countryCode: 'US',
    countryName: 'United States',
    organization: 'National Problem Gambling Helpline (NCPG)',
    phone: '1-800-522-4700',
    url: 'https://www.ncpgambling.org/help-treatment/',
  },
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    organization: 'National Gambling Helpline (GamCare)',
    phone: '0808 8020 133',
    url: 'https://www.gamcare.org.uk/',
  },
  CA: {
    countryCode: 'CA',
    countryName: 'Canada',
    organization: 'Gambling, Gaming & Technology Use / ConnexOntario',
    phone: '1-866-531-2600',
    url: 'https://www.responsiblegambling.org/for-the-public/problem-gambling-help/help-for-canadians/',
  },
  AU: {
    countryCode: 'AU',
    countryName: 'Australia',
    organization: 'Gambling Help Online',
    phone: '1800 858 858',
    url: 'https://www.gamblinghelponline.org.au/',
  },
  NZ: {
    countryCode: 'NZ',
    countryName: 'New Zealand',
    organization: 'Gambling Helpline NZ',
    phone: '0800 654 655',
    url: 'https://www.gamblinghelpline.co.nz/',
  },
  IE: {
    countryCode: 'IE',
    countryName: 'Ireland',
    organization: 'GamblingCare Ireland',
    phone: '1800 936 725',
    url: 'https://gamblingcare.ie/',
  },
  PL: {
    countryCode: 'PL',
    countryName: 'Poland',
    organization: 'Telefon Zaufania Uzależnienia Behawioralne (KCPU)',
    phone: '801 889 880',
    url: 'https://uzaleznieniabehawioralne.pl/',
  },
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    organization: 'BIÖG Beratung Glücksspielsucht',
    phone: '0800 1 37 27 00',
    url: 'https://www.check-dein-spiel.de/',
  },
  FR: {
    countryCode: 'FR',
    countryName: 'France',
    organization: 'Joueurs Info Service',
    phone: '09 74 75 13 13',
    url: 'https://www.joueurs-info-service.fr/',
  },
  ES: {
    countryCode: 'ES',
    countryName: 'Spain',
    organization: 'FEJAR (Ayuda Ludopatía)',
    phone: '900 200 225',
    url: 'https://fejar.org/',
  },
  NL: {
    countryCode: 'NL',
    countryName: 'Netherlands',
    organization: 'Loket Kansspel',
    phone: '0800 24 000 22',
    url: 'https://www.loketkansspel.nl/',
  },
  SE: {
    countryCode: 'SE',
    countryName: 'Sweden',
    organization: 'Stödlinjen',
    phone: '020-81 91 00',
    url: 'https://stodlinjen.se/',
  },
  NO: {
    countryCode: 'NO',
    countryName: 'Norway',
    organization: 'Hjelpelinjen',
    phone: '800 800 40',
    url: 'https://hjelpelinjen.no/',
  },
  DK: {
    countryCode: 'DK',
    countryName: 'Denmark',
    organization: 'StopSpillet',
    phone: '70 22 28 25',
    url: 'https://www.stopspillet.dk/',
  },
  FI: {
    countryCode: 'FI',
    countryName: 'Finland',
    organization: 'Peluuri',
    phone: '0800 100 101',
    url: 'https://www.peluuri.fi/',
  },
  IT: {
    countryCode: 'IT',
    countryName: 'Italy',
    organization: 'Telefono Verde Nazionale Gioco d’Azzardo (ISS)',
    phone: '800 558 822',
    url: 'https://www.iss.it/',
  },
  AT: {
    countryCode: 'AT',
    countryName: 'Austria',
    organization: 'Spielsuchthilfe Österreich',
    phone: '+43 1 544 13 57',
    url: 'https://www.spielsuchthilfe.at/',
  },
  CH: {
    countryCode: 'CH',
    countryName: 'Switzerland',
    organization: 'SOS-Spielsucht',
    phone: '0800 040 080',
    url: 'https://www.sos-spielsucht.ch/',
  },
  BE: {
    countryCode: 'BE',
    countryName: 'Belgium',
    organization: 'De Druglijn / Aide aux Joueurs',
    phone: '0800 35 777',
    url: 'https://www.gokhulp.be/',
  },
  PT: {
    countryCode: 'PT',
    countryName: 'Portugal',
    organization: 'Linha 1414 (ICAD)',
    phone: '1414',
    url: 'https://www.icad.pt/',
  },
  CZ: {
    countryCode: 'CZ',
    countryName: 'Czechia',
    organization: 'Národní linka pro odvykání',
    phone: '800 350 000',
    url: 'https://www.hazardni-hrani.cz/',
  },
};

/**
 * Map IANA time zones to ISO 3166-1 alpha-2 country codes locally with zero network requests.
 */
const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  // United States
  'America/New_York': 'US',
  'America/Detroit': 'US',
  'America/Kentucky/Louisville': 'US',
  'America/Kentucky/Monticello': 'US',
  'America/Indiana/Indianapolis': 'US',
  'America/Indiana/Vincennes': 'US',
  'America/Indiana/Winamac': 'US',
  'America/Indiana/Marengo': 'US',
  'America/Indiana/Petersburg': 'US',
  'America/Indiana/Vevay': 'US',
  'America/Chicago': 'US',
  'America/Indiana/Tell_City': 'US',
  'America/Indiana/Knox': 'US',
  'America/Menominee': 'US',
  'America/North_Dakota/Center': 'US',
  'America/North_Dakota/New_Salem': 'US',
  'America/North_Dakota/Beulah': 'US',
  'America/Denver': 'US',
  'America/Boise': 'US',
  'America/Phoenix': 'US',
  'America/Los_Angeles': 'US',
  'America/Anchorage': 'US',
  'America/Juneau': 'US',
  'America/Sitka': 'US',
  'America/Metlakatla': 'US',
  'America/Yakutat': 'US',
  'America/Nome': 'US',
  'America/Adak': 'US',
  'Pacific/Honolulu': 'US',
  'US/Eastern': 'US',
  'US/Central': 'US',
  'US/Mountain': 'US',
  'US/Pacific': 'US',

  // Canada
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA',
  'America/Halifax': 'CA',
  'America/St_Johns': 'CA',
  'America/Regina': 'CA',
  'America/Montreal': 'CA',
  'America/Moncton': 'CA',
  'America/Whitehorse': 'CA',
  'America/Yellowknife': 'CA',

  // United Kingdom & Ireland
  'Europe/London': 'GB',
  'Europe/Belfast': 'GB',
  'Europe/Dublin': 'IE',

  // Australia & New Zealand
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU',
  'Australia/Hobart': 'AU',
  'Australia/Darwin': 'AU',
  'Australia/Canberra': 'AU',
  'Pacific/Auckland': 'NZ',
  'Pacific/Chatham': 'NZ',

  // Europe
  'Europe/Warsaw': 'PL',
  'Europe/Berlin': 'DE',
  'Europe/Busingen': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Madrid': 'ES',
  'Atlantic/Canary': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Helsinki': 'FI',
  'Europe/Rome': 'IT',
  'Europe/Vienna': 'AT',
  'Europe/Zurich': 'CH',
  'Europe/Brussels': 'BE',
  'Europe/Lisbon': 'PT',
  'Atlantic/Madeira': 'PT',
  'Atlantic/Azores': 'PT',
  'Europe/Prague': 'CZ',
};

/**
 * Fallback mapping when a browser only provides a bare language tag (e.g., "pl" -> "PL").
 * Deliberately excludes multi-country languages like "en", "es", "fr", "de", "pt".
 */
const SINGLE_COUNTRY_LANGUAGE_FALLBACK: Record<string, string> = {
  pl: 'PL',
  nl: 'NL',
  sv: 'SE',
  nb: 'NO',
  nn: 'NO',
  no: 'NO',
  da: 'DK',
  fi: 'FI',
  it: 'IT',
  cs: 'CZ',
};

function extractCountryFromLanguageTag(tag: string): string | null {
  const normalized = tag.trim().replace(/_/g, '-');
  if (!normalized) return null;

  const parts = normalized.split('-');
  // Look for a 2-letter ISO region subtag (e.g. "en-GB", "fr-CA", "zh-Hans-US")
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    if (/^[a-zA-Z]{2}$/.test(part)) {
      const region = part.toUpperCase();
      if (HELPLINES_BY_COUNTRY[region]) {
        return region;
      }
    }
  }

  // Fallback for unambiguous single-country primary language tags
  const primary = parts[0].toLowerCase();
  const mapped = SINGLE_COUNTRY_LANGUAGE_FALLBACK[primary];
  if (mapped && HELPLINES_BY_COUNTRY[mapped]) {
    return mapped;
  }

  return null;
}

/**
 * Resolve the user's likely local gambling helpline 100% locally with zero network requests.
 * Priority:
 *   1. IANA timeZone -> country mapping
 *   2. navigator.languages region tags (and unambiguous single-country language tags)
 *   3. Universal international fallback (findahelpline.com)
 */
export function resolveLocalHelpline(
  timeZone?: string,
  languages?: readonly string[],
): HelplineInfo {
  if (timeZone) {
    const country = TIMEZONE_TO_COUNTRY[timeZone];
    if (country && HELPLINES_BY_COUNTRY[country]) {
      return HELPLINES_BY_COUNTRY[country];
    }
  }

  if (languages && languages.length > 0) {
    for (const lang of languages) {
      const country = extractCountryFromLanguageTag(lang);
      if (country && HELPLINES_BY_COUNTRY[country]) {
        return HELPLINES_BY_COUNTRY[country];
      }
    }
  }

  return INTERNATIONAL_FALLBACK;
}

/**
 * Browser helper that reads local timezone and languages without making any network calls.
 */
export function detectBrowserHelpline(): HelplineInfo {
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }

  let languages: readonly string[] | undefined;
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      languages = navigator.languages;
    } else if (navigator.language) {
      languages = [navigator.language];
    }
  }

  return resolveLocalHelpline(timeZone, languages);
}

/**
 * Render the footer helpline HTML string for a resolved HelplineInfo.
 * Pure function so it can be unit-tested across all supported countries and fallbacks.
 */
export function formatHelplineFooterHtml(helpline: HelplineInfo): string {
  const isFallback = helpline.countryCode === INTERNATIONAL_FALLBACK.countryCode;

  const helplineLinkHtml = helpline.phone
    ? `<strong>${helpline.organization}</strong> (${helpline.countryName}): <a href="tel:${helpline.phone.replace(/[^+\d]/g, '')}">${helpline.phone}</a> · <a href="${helpline.url}" target="_blank" rel="noopener noreferrer">Website</a>`
    : `<strong>${helpline.organization}</strong>: <a href="${helpline.url}" target="_blank" rel="noopener noreferrer">findahelpline.com</a>`;

  const otherCountriesHtml = isFallback
    ? ''
    : ` · <a href="${INTERNATIONAL_FALLBACK.url}" target="_blank" rel="noopener noreferrer" class="other-countries-link">Other countries</a>`;

  return `${helplineLinkHtml}${otherCountriesHtml}`;
}
