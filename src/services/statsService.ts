import {
  DOSM_HOUSEHOLD_INCOME_API_URL,
  DOSM_HOUSEHOLD_POVERTY_API_URL,
} from "../constants/api/api";

import {
  STATISTICS_CACHE_DURATION_MS,
  STATISTICS_REQUEST_TIMEOUT_MS,
  STATISTICS_CACHE_VERSION,
  STATISTICS_CACHE_KEYS,
} from "../constants/statistics/statistics";

export type HouseholdIncomeResult = {
  year: number;
  meanIncome: number;
  medianIncome: number;
};

export type PovertyResult = {
  year: number;
  absolutePovertyRate: number;
  hardcorePovertyRate: number;
  relativePovertyRate: number;
};

export type StatisticsResult<T> = {
  data: T;
  fetchedAt: number;
  isStale: boolean;
};

type CacheEntry<T> = {
  version: number;
  data: T;
  fetchedAt: number;
  expiresAt: number;
};

type CacheState<T> = {
  entry: CacheEntry<T> | null;
  pending: Promise<StatisticsResult<T>> | null;
};

type StatisticsConfig<T> = {
  url: string;
  cacheKey: string;
  parseRecord: (record: unknown) => T;
  isValidData: (data: unknown) => data is T;
};

const householdIncomeCache: CacheState<HouseholdIncomeResult> = {
  entry: null,
  pending: null,
};

const povertyCache: CacheState<PovertyResult> = {
  entry: null,
  pending: null,
};

const isRecord = (
    value: unknown
): value is Record<string, unknown> => {
  return (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
  );
};

const isNonNegativeNumber = (
    value: unknown
): value is number => {
  return (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= 0
  );
};

const isPercentage = (
    value: unknown
): value is number => {
  return isNonNegativeNumber(value) && value <= 100;
};

const isValidYear = (
    value: unknown
): value is number => {
  return (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1900 &&
      value <= new Date().getFullYear()
  );
};

const parseYear = (date: unknown): number => {
  if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date))
  ) {
    throw new Error("Invalid statistics reporting date.");
  }

  const year = Number(date.slice(0, 4));

  if (!isValidYear(year)) {
    throw new Error("Invalid statistics reporting year.");
  }

  return year;
};

// Validate normalized household income data
const isValidHouseholdIncome = (
    data: unknown
): data is HouseholdIncomeResult => {
  return (
      isRecord(data) &&
      isValidYear(data.year) &&
      isNonNegativeNumber(data.meanIncome) &&
      isNonNegativeNumber(data.medianIncome)
  );
};

// Validate normalized poverty data
const isValidPoverty = (
    data: unknown
): data is PovertyResult => {
  return (
      isRecord(data) &&
      isValidYear(data.year) &&
      isPercentage(data.absolutePovertyRate) &&
      isPercentage(data.hardcorePovertyRate) &&
      isPercentage(data.relativePovertyRate)
  );
};

// Normalize household income API response
const parseHouseholdIncome = (
    record: unknown
): HouseholdIncomeResult => {
  if (!isRecord(record)) {
    throw new Error("Invalid household income record.");
  }

  const data = {
    year: parseYear(record.date),
    meanIncome: record.income_mean,
    medianIncome: record.income_median,
  };

  if (!isValidHouseholdIncome(data)) {
    throw new Error("Invalid household income data.");
  }

  return data;
};

// Normalize poverty API response
const parsePoverty = (
    record: unknown
): PovertyResult => {
  if (!isRecord(record)) {
    throw new Error("Invalid poverty record.");
  }

  const data = {
    year: parseYear(record.date),
    absolutePovertyRate: record.poverty_absolute,
    hardcorePovertyRate: record.poverty_hardcore,
    relativePovertyRate: record.poverty_relative,
  };

  if (!isValidPoverty(data)) {
    throw new Error("Invalid poverty data.");
  }

  return data;
};

const householdIncomeConfig: StatisticsConfig<HouseholdIncomeResult> = {
  url: DOSM_HOUSEHOLD_INCOME_API_URL,
  cacheKey: STATISTICS_CACHE_KEYS.householdIncome,
  parseRecord: parseHouseholdIncome,
  isValidData: isValidHouseholdIncome,
};

const povertyConfig: StatisticsConfig<PovertyResult> = {
  url: DOSM_HOUSEHOLD_POVERTY_API_URL,
  cacheKey: STATISTICS_CACHE_KEYS.poverty,
  parseRecord: parsePoverty,
  isValidData: isValidPoverty,
};

// Retrieve and validate persistent cache
const readPersistentCache = <T>(
    config: StatisticsConfig<T>
): CacheEntry<T> | null => {
  try {
    const stored = localStorage.getItem(config.cacheKey);

    if (!stored) {
      return null;
    }

    const entry: unknown = JSON.parse(stored);

    if (
        !isRecord(entry) ||
        entry.version !== STATISTICS_CACHE_VERSION ||
        !config.isValidData(entry.data) ||
        !isNonNegativeNumber(entry.fetchedAt) ||
        !isNonNegativeNumber(entry.expiresAt) ||
        entry.fetchedAt > Date.now() ||
        entry.expiresAt !==
        entry.fetchedAt + STATISTICS_CACHE_DURATION_MS
    ) {
      return null;
    }

    return {
      version: STATISTICS_CACHE_VERSION,
      data: entry.data,
      fetchedAt: entry.fetchedAt,
      expiresAt: entry.expiresAt,
    };
  } catch (error) {
    if (__DEV__) {
      console.error("Failed to read statistics cache:", error);
    }

    return null;
  }
};

// Persist successfully retrieved statistics
const writePersistentCache = <T>(
    cacheKey: string,
    entry: CacheEntry<T>
): void => {
  try {
    localStorage.setItem(
        cacheKey,
        JSON.stringify(entry)
    );
  } catch (error) {
    if (__DEV__) {
      console.error("Failed to persist statistics cache:", error);
    }
  }
};

// Retrieve the latest record with a request timeout
const fetchLatestRecord = async (
    url: string
): Promise<unknown> => {
  const controller = new AbortController();

  const timeout = setTimeout(
      () => controller.abort(),
      STATISTICS_REQUEST_TIMEOUT_MS
  );

  try {
    const response = await fetch(
        `${url}&sort=-date&limit=1`,
        {
          signal: controller.signal,
        }
    );

    if (!response.ok) {
      throw new Error(
          `Statistics lookup failed with status ${response.status}`
      );
    }

    const data: unknown = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("No statistics records available.");
    }

    return data[0];
  } finally {
    clearTimeout(timeout);
  }
};

// Prepare the result with cache freshness information
const buildResult = <T>(
    entry: CacheEntry<T>
): StatisticsResult<T> => {
  return {
    data: entry.data,
    fetchedAt: entry.fetchedAt,
    isStale: Date.now() >= entry.expiresAt,
  };
};

// Fetch and cache statistics with stale-data fallback
const fetchAndCacheStatistics = async <T>(
    config: StatisticsConfig<T>,
    cache: CacheState<T>
): Promise<StatisticsResult<T>> => {
  try {
    const record = await fetchLatestRecord(config.url);
    const data = config.parseRecord(record);
    const fetchedAt = Date.now();

    const entry: CacheEntry<T> = {
      version: STATISTICS_CACHE_VERSION,
      data,
      fetchedAt,
      expiresAt: fetchedAt + STATISTICS_CACHE_DURATION_MS,
    };

    cache.entry = entry;

    writePersistentCache(config.cacheKey, entry);

    return buildResult(entry);
  } catch (error) {
    if (__DEV__) {
      console.error("Failed to retrieve statistics:", error);
    }

    if (cache.entry) {
      return buildResult(cache.entry);
    }

    throw error;
  }
};

// Reuse valid cached data and deduplicate concurrent requests
const getStatistics = <T>(
    config: StatisticsConfig<T>,
    cache: CacheState<T>
): Promise<StatisticsResult<T>> => {
  if (cache.pending) {
    return cache.pending;
  }

  if (!cache.entry) {
    cache.entry = readPersistentCache(config);
  }

  if (
      cache.entry &&
      Date.now() < cache.entry.expiresAt
  ) {
    return Promise.resolve(buildResult(cache.entry));
  }

  cache.pending = fetchAndCacheStatistics(
      config,
      cache
  ).finally(() => {
    cache.pending = null;
  });

  return cache.pending;
};

export const getLatestHouseholdIncome = (
): Promise<StatisticsResult<HouseholdIncomeResult>> => {
  return getStatistics(
      householdIncomeConfig,
      householdIncomeCache
  );
};

export const getLatestPovertyStats = (
): Promise<StatisticsResult<PovertyResult>> => {
  return getStatistics(
      povertyConfig,
      povertyCache
  );
};
