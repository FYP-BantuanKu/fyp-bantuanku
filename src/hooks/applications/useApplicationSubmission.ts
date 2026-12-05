import { useCallback, useRef, useState } from "react";

import type {
  ApplicationSummary,
  ExternalSubmissionState,
  JkmSubmissionResult,
  StrSubmissionResult
} from "../../types/applications";

import type { PreliminaryEligibilitySnapshot } from "../../types/eligibility";

import {
  isApplicationSubmitted,
  isExistingSubmission,
  getApplicationSubmissionActionMode,
  canSubmitApplication
} from "../../utils/applications/applicationUtils";

type ApplicationSubmissionResult = StrSubmissionResult | JkmSubmissionResult;

export type SubmissionStateRefreshResult =
    | {
  verified: true;
  state: ExternalSubmissionState | null;
}
    | {
  verified: false;
};

type GetExternalSubmissionState = (
    applicationId: string
) => Promise<ExternalSubmissionState | null>;

export default function useApplicationSubmission<TConfirmation extends ApplicationSubmissionResult>(
    getExternalSubmissionState: GetExternalSubmissionState
) {
  const [application, setApplication] = useState<ApplicationSummary | null>(null);
  const [confirmation, setConfirmation] = useState<TConfirmation | null>(null);
  const [externalSubmissionState, setExternalSubmissionState] = useState<ExternalSubmissionState | null>(null);
  const [preliminaryEligibility, setPreliminaryEligibility] = useState<PreliminaryEligibilitySnapshot | null>(null);

  const [submissionStateVerified, setSubmissionStateVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const operationRef = useRef(false);
  const applicationRef = useRef<ApplicationSummary | null>(null);

  const busy = loading || submitting || saving;

  const alreadySubmitted = isApplicationSubmitted(
      application?.status,
      externalSubmissionState,
  );

  const requiresRecovery = isExistingSubmission(
      externalSubmissionState
  );

  const applicationLocked =
      !submissionStateVerified ||
      requiresRecovery ||
      alreadySubmitted;

  const canEdit = !!application && !applicationLocked && !busy;

  const mode = getApplicationSubmissionActionMode(
      alreadySubmitted,
      requiresRecovery,
      !!confirmation
  );

  const getCanSubmit = (
      applicationReady: boolean,
      declarationAccepted = true
  ): boolean => {
    return canSubmitApplication({
      hasApplication: !!application,
      submissionStateVerified,
      busy,
      requiresRecovery,
      alreadySubmitted,
      hasConfirmation: !!confirmation,
      applicationReady,
      declarationAccepted,
    });
  };

  // Refresh the latest external submission state
  const refreshSubmissionState = useCallback(async (
      applicationId: string
  ): Promise<SubmissionStateRefreshResult> => {
    setSubmissionStateVerified(false);

    try {
      const submissionState =
          await getExternalSubmissionState(applicationId);

      setExternalSubmissionState(submissionState);
      setSubmissionStateVerified(true);

      return {
        verified: true,
        state: submissionState
      };
    } catch {
      setSubmissionStateVerified(false);

      return {
        verified: false
      };
    }
  }, [getExternalSubmissionState]);

  // Apply external submission confirmation
  const applyConfirmation = useCallback((
      result: TConfirmation,
      currentApplication: ApplicationSummary
  ) => {
    setConfirmation(result);
    setExternalSubmissionState("submitted");
    setSubmissionStateVerified(true);

    const updatedApplication: ApplicationSummary = {
      ...currentApplication,
      status: "simulated_submitted",
      simulatedSubmittedAt: result.submittedAt,
    };

    applicationRef.current = updatedApplication;
    setApplication(updatedApplication);
  }, []);

  return {
    application,
    setApplication,

    confirmation,
    setConfirmation,

    externalSubmissionState,
    setExternalSubmissionState,

    preliminaryEligibility,
    setPreliminaryEligibility,

    submissionStateVerified,
    setSubmissionStateVerified,

    loading,
    setLoading,

    submitting,
    setSubmitting,

    saving,
    setSaving,

    error,
    setError,

    operationRef,
    applicationRef,

    busy,
    alreadySubmitted,
    requiresRecovery,
    applicationLocked,
    canEdit,
    mode,

    getCanSubmit,
    refreshSubmissionState,
    applyConfirmation,
  };
}
