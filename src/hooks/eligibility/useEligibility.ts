import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import {
  assessApplicantEligibility,
  assessAllApplicantEligibility
} from "../../services/eligibility/eligibility.ts";
import type {
  ApplicantEligibilityAssessment,
  EligibilityAssessmentOptions,
  ProgramEligibilityCheck,
  SupportedProgramCode,
} from "../../services/eligibility/eligibility.ts";
import { logEligibilityTestReport } from "../../utils/eligibility/eligibilityTestLogger.ts";

export interface UseEligibilityReturn {
  assessment: ApplicantEligibilityAssessment | null;
  assessments: ProgramEligibilityCheck[];
  loading: boolean;
  error: string | null;
  hasChecked: boolean;

  assessEligibility: (
      programCode: SupportedProgramCode,
      options?: EligibilityAssessmentOptions
  ) => Promise<ApplicantEligibilityAssessment | null>;

  assessAllEligibility: (
      options?: EligibilityAssessmentOptions
  ) => Promise<ProgramEligibilityCheck[] | null>;

  getProgramCheck: (
      programCode: SupportedProgramCode
  ) => ProgramEligibilityCheck | null;

  invalidateEligibility: (
      programCode?: SupportedProgramCode
  ) => void;

  resetEligibility: () => void;
}

export function useEligibility(
    testAccountId = "Unspecified"
): UseEligibilityReturn {
  const [assessment, setAssessment] =
      useState<ApplicantEligibilityAssessment | null>(null);

  const [assessments, setAssessments] =
      useState<ProgramEligibilityCheck[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [hasChecked, setHasChecked] = useState(false);

  // Prevent overlapping and outdated requests
  const requestIdRef = useRef(0);
  const loadingRef = useRef(false);

  // Invalidate pending requests on unmount
  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      loadingRef.current = false;
    };
  }, []);

  // Update an individual program result
  const updateProgramCheck = useCallback(
      (programCheck: ProgramEligibilityCheck) => {
        setAssessments((previous) => [
          ...previous.filter(
              (item) =>
                  item.programCode !== programCheck.programCode
          ),
          programCheck
        ]);
      },
      []
  );

  // Assess an individual program
  const assessEligibility = useCallback(
      async (
          programCode: SupportedProgramCode,
          options: EligibilityAssessmentOptions = {}
      ): Promise<ApplicantEligibilityAssessment | null> => {
        if (loadingRef.current) {
          return null;
        }

        const requestId = ++requestIdRef.current;

        loadingRef.current = true;

        setLoading(true);
        setError(null);
        setAssessment(null);
        setHasChecked(true);

        try {
          const result = await assessApplicantEligibility(
              programCode,
              options
          );

          if (requestId !== requestIdRef.current) {
            return null;
          }

          setAssessment(result);

          updateProgramCheck({
            programCode,
            assessment: result,
            error: null
          });

          return result;
        } catch (err) {
          if (requestId !== requestIdRef.current) {
            return null;
          }

          const message =
              err instanceof Error
                  ? err.message
                  : "Unable to assess eligibility. Please try again.";

          if (__DEV__) {
            console.error(
                "[useEligibility] Single-program assessment failed:",
                err
            );
          }

          setError(message);

          updateProgramCheck({
            programCode,
            assessment: null,
            error: message
          });

          return null;
        } finally {
          if (requestId === requestIdRef.current) {
            loadingRef.current = false;
            setLoading(false);
          }
        }
      },
      [updateProgramCheck]
  );

  // Assess all supported programs
  const assessAllEligibility = useCallback(
      async (
          options: EligibilityAssessmentOptions = {}
      ): Promise<ProgramEligibilityCheck[] | null> => {
        if (loadingRef.current) {
          return null;
        }

        const requestId = ++requestIdRef.current;

        loadingRef.current = true;

        setLoading(true);
        setError(null);
        setAssessment(null);
        setHasChecked(true);

        try {
          const results = await assessAllApplicantEligibility(
              options
          );

          if (requestId !== requestIdRef.current) {
            return null;
          }

          setAssessments(results);

          if (__DEV__) {
            logEligibilityTestReport(
                testAccountId,
                results.map((item) => ({
                  programCode: item.programCode,
                  status: item.assessment?.result.status ?? null,
                  error: item.error
                      ? String(item.error)
                      : null,
                  matchedRuleIds:
                  item.assessment?.result.matchedRuleIds,
                  missingInformation:
                  item.assessment?.result.missingInformation,
                  unmetConditions:
                  item.assessment?.result.unmetConditions,
                }))
            );
          }

          return results;
        } catch (err) {
          if (requestId !== requestIdRef.current) {
            return null;
          }

          const message =
              err instanceof Error
                  ? err.message
                  : "Unable to check program eligibility. Please try again.";

          if (__DEV__) {
            console.error(
                "[useEligibility] All-program assessment failed:",
                err
            );
          }

          setError(message);

          return null;
        } finally {
          if (requestId === requestIdRef.current) {
            loadingRef.current = false;
            setLoading(false);
          }
        }
      },
      [testAccountId]
  );

  // Retrieve an existing program result
  const getProgramCheck = useCallback(
      (
          programCode: SupportedProgramCode
      ): ProgramEligibilityCheck | null => {
        return assessments.find(
            (item) => item.programCode === programCode
        ) ?? null;
      },
      [assessments]
  );

  // Invalidate outdated assessment results
  const invalidateEligibility = useCallback(
      (programCode?: SupportedProgramCode) => {
        requestIdRef.current += 1;
        loadingRef.current = false;

        setLoading(false);
        setError(null);

        if (!programCode) {
          setAssessment(null);
          setAssessments([]);
          setHasChecked(false);

          return;
        }

        setAssessment((previous) =>
            previous?.programCode === programCode
                ? null
                : previous
        );

        setAssessments((previous) =>
            previous.filter(
                (item) => item.programCode !== programCode
            )
        );
      },
      []
  );

  // Clear all eligibility state
  const resetEligibility = useCallback(() => {
    invalidateEligibility();
  }, [invalidateEligibility]);

  return {
    assessment,
    assessments,
    loading,
    error,
    hasChecked,
    assessEligibility,
    assessAllEligibility,
    getProgramCheck,
    invalidateEligibility,
    resetEligibility,
  };
}
