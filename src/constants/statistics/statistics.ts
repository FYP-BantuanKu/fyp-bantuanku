export const STATISTICS_CACHE_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const STATISTICS_REQUEST_TIMEOUT_MS = 10000;

export const STATISTICS_CACHE_VERSION = 1;

export const STATISTICS_CACHE_KEYS = {
  householdIncome: "bantuanku-statistics-household-income",
  poverty: "bantuanku-statistics-poverty",
} as const;

export const STATISTICS_SOURCE_URLS = {
  householdIncome: "https://open.dosm.gov.my/data-catalogue/hh_income",
  poverty: "https://open.dosm.gov.my/data-catalogue/hh_poverty",
} as const;
