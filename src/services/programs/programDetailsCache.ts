import type { SupportedLanguage } from "../../i18n/types";
import type { SupportedProgramCode } from "../eligibility/eligibility";
import type { ProgramDetails } from "../../types/programs";

import {
  PROGRAM_DETAILS_CACHE_TTL_MS,
  STR_SCHEME_YEAR,
} from "../../constants/programs/programDetails";

interface ProgramDetailsCacheEntry {
  details: ProgramDetails | null;
  fetchedAt: number;
  pending: Promise<ProgramDetails> | null;
}

const cache = new Map<string, ProgramDetailsCacheEntry>();

// Generate a language-specific cache key
function buildCacheKey(
    programCode: SupportedProgramCode,
    language: SupportedLanguage
): string {
  return programCode === "STR"
      ? `${programCode}:${STR_SCHEME_YEAR}:${language}`
      : `${programCode}:${language}`;
}

// Retrieve previously cached details including expired entries
export function getCachedProgramDetails(
    programCode: SupportedProgramCode,
    language: SupportedLanguage
): ProgramDetails | null {
  const key = buildCacheKey(programCode, language);

  return cache.get(key)?.details ?? null;
}

// Retrieve program details using cache and request deduplication
export function getOrFetchProgramDetails(
    programCode: SupportedProgramCode,
    language: SupportedLanguage,
    fetchDetails: () => Promise<ProgramDetails>,
    forceRefresh = false
): Promise<ProgramDetails> {
  const key = buildCacheKey(programCode, language);

  let entry = cache.get(key);

  if (!entry) {
    entry = {
      details: null,
      fetchedAt: 0,
      pending: null,
    };

    cache.set(key, entry);
  }

  const currentEntry = entry;

  // Reuse an existing request
  if (currentEntry.pending) {
    return currentEntry.pending;
  }

  const isFresh =
      currentEntry.details !== null &&
      Date.now() - currentEntry.fetchedAt <
      PROGRAM_DETAILS_CACHE_TTL_MS;

  // Return valid cached information
  if (
      !forceRefresh &&
      isFresh &&
      currentEntry.details
  ) {
    return Promise.resolve(currentEntry.details);
  }

  // Retrieve and cache the latest information
  const pending = Promise.resolve()
      .then(fetchDetails)
      .then((details) => {
        currentEntry.details = details;
        currentEntry.fetchedAt = Date.now();

        return details;
      })
      .finally(() => {
        currentEntry.pending = null;

        // Do not retain failed empty cache entries
        if (
            !currentEntry.details &&
            cache.get(key) === currentEntry
        ) {
          cache.delete(key);
        }
      });

  currentEntry.pending = pending;

  return pending;
}
