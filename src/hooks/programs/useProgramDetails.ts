import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import type { SupportedLanguage } from "../../i18n/types";
import type { SupportedProgramCode } from "../../services/eligibility/eligibility";
import type { ProgramDetails } from "../../types/programs";

import { isSupportedLanguage } from "../../i18n/language";

import {
  getProgramDetails,
} from "../../services/programs/programDetailsService";

import {
  getCachedProgramDetails,
} from "../../services/programs/programDetailsCache";

type ProgramDetailsMap = Partial<
    Record<SupportedProgramCode, ProgramDetails>
>;

interface ProgramDetailsState {
  key: string;
  details: ProgramDetailsMap;
  failedPrograms: SupportedProgramCode[];
  loading: boolean;
  refreshing: boolean;
}

// Retrieve cached information for the requested programs
function getCachedDetails(
    programCodes: readonly SupportedProgramCode[],
    language: SupportedLanguage
): ProgramDetailsMap {
  const details: ProgramDetailsMap = {};

  for (const programCode of programCodes) {
    const cached = getCachedProgramDetails(
        programCode,
        language
    );

    if (cached) {
      details[programCode] = cached;
    }
  }

  return details;
}

// Retrieve localized information for one or more programs
export function useProgramDetails(
    programCodes: readonly SupportedProgramCode[]
) {
  const { i18n } = useTranslation();

  const currentLanguage =
      i18n.resolvedLanguage ?? i18n.language;

  const normalizedLanguage = currentLanguage
      .toLowerCase()
      .split("-")[0];

  const language: SupportedLanguage =
      isSupportedLanguage(normalizedLanguage)
          ? normalizedLanguage
          : "en";

  // Stabilize the program selection across renders
  const programCodesKey = [...new Set(programCodes)]
      .sort()
      .join(",");

  const requestedCodes = useMemo(
      () => programCodesKey
          ? programCodesKey.split(",") as SupportedProgramCode[]
          : [],
      [programCodesKey]
  );

  const requestKey = `${language}:${programCodesKey}`;

  const requestIdRef = useRef(0);

  const [state, setState] = useState<ProgramDetailsState>(
      () => ({
        key: requestKey,
        details: getCachedDetails(
            requestedCodes,
            language
        ),
        failedPrograms: [],
        loading: requestedCodes.length > 0,
        refreshing: false,
      })
  );

  // Retrieve program information independently
  const loadDetails = useCallback(async (
      forceRefresh = false
  ): Promise<void> => {
    const requestId = ++requestIdRef.current;

    const cachedDetails = getCachedDetails(
        requestedCodes,
        language
    );

    setState({
      key: requestKey,
      details: cachedDetails,
      failedPrograms: [],
      loading:
          !forceRefresh &&
          requestedCodes.some(
              (code) => !cachedDetails[code]
          ),
      refreshing:
          forceRefresh &&
          requestedCodes.length > 0,
    });

    const results = await Promise.allSettled(
        requestedCodes.map((programCode) =>
            getProgramDetails(
                programCode,
                language,
                { forceRefresh }
            )
        )
    );

    if (requestId !== requestIdRef.current) {
      return;
    }

    const details = getCachedDetails(
        requestedCodes,
        language
    );

    const failedPrograms: SupportedProgramCode[] = [];

    results.forEach((result, index) => {
      const programCode = requestedCodes[index];

      if (result.status === "fulfilled") {
        details[programCode] = result.value;
      } else {
        failedPrograms.push(programCode);

        if (__DEV__) {
          console.error(
              `Failed to load ${programCode} program details:`,
              result.reason
          );
        }
      }
    });

    setState({
      key: requestKey,
      details,
      failedPrograms,
      loading: false,
      refreshing: false,
    });
  }, [
    requestedCodes,
    language,
    requestKey,
  ]);

  // Reload when the program selection or language changes
  useEffect(() => {
    void loadDetails();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadDetails]);

  // Force retrieval of the latest program information
  const refreshDetails = useCallback(
      () => loadDetails(true),
      [loadDetails]
  );

  // Prevent information from a previous language or program
  // from being displayed while a new request is starting
  const currentState =
      state.key === requestKey
          ? state
          : {
            key: requestKey,
            details: getCachedDetails(
                requestedCodes,
                language
            ),
            failedPrograms: [],
            loading: requestedCodes.length > 0,
            refreshing: false,
          };

  return {
    language,
    details: currentState.details,
    loading: currentState.loading,
    refreshing: currentState.refreshing,
    failedPrograms: currentState.failedPrograms,
    error: currentState.failedPrograms.length > 0,
    refreshDetails,
  };
}
