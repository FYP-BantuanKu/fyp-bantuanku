import { useCallback, useEffect, useRef, useState } from "react";

import {
  getLatestHouseholdIncome,
  getLatestPovertyStats,
} from "../../services/statsService";

import type {
  HouseholdIncomeResult,
  PovertyResult,
  StatisticsResult,
} from "../../services/statsService";

export type UseMalaysiaStatisticsResult = {
  householdIncome: StatisticsResult<HouseholdIncomeResult> | null;
  poverty: StatisticsResult<PovertyResult> | null;
  householdIncomeError: boolean;
  povertyError: boolean;
  loading: boolean;
  refreshing: boolean;
  hasData: boolean;
  hasError: boolean;
  isStale: boolean;
  refresh: () => Promise<void>;
};

export function useMalaysiaStatistics(): UseMalaysiaStatisticsResult {
  const [householdIncome, setHouseholdIncome] = useState<StatisticsResult<HouseholdIncomeResult> | null>(null);
  const [poverty, setPoverty] = useState<StatisticsResult<PovertyResult> | null>(null);
  const [householdIncomeError, setHouseholdIncomeError] = useState(false);
  const [povertyError, setPovertyError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const requestIdRef = useRef(0);

  // Retrieve both datasets independently
  const loadStatistics = useCallback(
      async (isRefresh = false): Promise<void> => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setHouseholdIncomeError(false);
        setPovertyError(false);

        try {
          const [incomeResult, povertyResult] =
              await Promise.allSettled([
                getLatestHouseholdIncome(),
                getLatestPovertyStats(),
              ]);

          if (requestId !== requestIdRef.current) {
            return;
          }

          if (incomeResult.status === "fulfilled") {
            setHouseholdIncome(incomeResult.value);
          } else {
            setHouseholdIncomeError(true);
          }

          if (povertyResult.status === "fulfilled") {
            setPoverty(povertyResult.value);
          } else {
            setPovertyError(true);
          }
        } finally {
          if (requestId === requestIdRef.current) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      },
      []
  );

  // Load statistics when the hook mounts
  useEffect(() => {
    void loadStatistics();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadStatistics]);

  // Refresh statistics while respecting the service cache
  const refresh = useCallback(async (): Promise<void> => {
    await loadStatistics(true);
  }, [loadStatistics]);

  const hasData =
      householdIncome !== null ||
      poverty !== null;

  const hasError =
      householdIncomeError ||
      povertyError;

  const isStale =
      householdIncome?.isStale === true ||
      poverty?.isStale === true;

  return {
    householdIncome,
    poverty,
    householdIncomeError,
    povertyError,
    loading,
    refreshing,
    hasData,
    hasError,
    isStale,
    refresh,
  };
}
