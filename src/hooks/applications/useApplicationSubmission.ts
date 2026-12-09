import { useCallback, useRef, useState } from "react";

import type {
  ApplicationSummary,
  ExternalSubmissionState,
  JkmSubmissionResult,
  StrSubmissionResult
} from "../../types/applications";

import type { PreliminaryEligibilitySnapshot } from "../../types/eligibility";
import { getMyApplications } from "../../services/applications/applicationServices";

import {
  isApplicationSubmitted,
  isExistingSubmission,
  getApplicationSubmissionActionMode,
  canSubmitApplication,
  hasBlockingExternalApplication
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

export type ApplicationRestrictionRefreshResult =
    | {
  verified: true;
  blocked: boolean;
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

  const [applicationRestriction, setApplicationRestriction] =
      useState<{
        applicationId: string;
        blocked: boolean;
      } | null>(null);

  const [restrictionCheckFailed, setRestrictionCheckFailed] = useState(false);

  const restrictionRequestIdRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const operationRef = useRef(false);
  const applicationRef = useRef<ApplicationSummary | null>(null);

  // Verify whether another application prevents editing or submission
  const refreshApplicationRestriction = useCallback(async (
      currentApplication: ApplicationSummary
  ): Promise<ApplicationRestrictionRefreshResult> => {
    const requestId = ++restrictionRequestIdRef.current;

    // setApplicationRestriction(null);
    setRestrictionCheckFailed(false);

    try {
      const applications = await getMyApplications();

      if (requestId !== restrictionRequestIdRef.current) {
        return { verified: false };
      }

      const blocked = hasBlockingExternalApplication(
          currentApplication,
          applications
      );

      setApplicationRestriction({
        applicationId: currentApplication.id,
        blocked,
      });

      return {
        verified: true,
        blocked,
      };
    } catch (error) {
      if (requestId !== restrictionRequestIdRef.current) {
        return { verified: false };
      }

      setApplicationRestriction(null);
      setRestrictionCheckFailed(true);

      if (__DEV__) {
        console.error(
            "Failed to verify application restriction:",
            error
        );
      }

      return { verified: false };
    }
  }, []);

  const busy = loading || submitting || saving;

  const alreadySubmitted = isApplicationSubmitted(
      application?.status,
      externalSubmissionState,
  );

  const requiresRecovery = isExistingSubmission(
      externalSubmissionState
  );

  // Existing submissions must remain accessible for recovery
  const requiresRestrictionCheck =
      !!application &&
      !alreadySubmitted &&
      !requiresRecovery;

  const restrictionVerified =
      !requiresRestrictionCheck ||
      applicationRestriction?.applicationId === application?.id;

  const restrictedByExistingApplication =
      requiresRestrictionCheck &&
      restrictionVerified &&
      applicationRestriction?.blocked === true;

  const applicationLocked =
      !submissionStateVerified ||
      requiresRecovery ||
      alreadySubmitted ||
      !restrictionVerified ||
      restrictedByExistingApplication;

  const canEdit =
      !!application &&
      !applicationLocked &&
      !busy;

  const mode = getApplicationSubmissionActionMode(
      alreadySubmitted,
      requiresRecovery,
      !!confirmation
  );

  const getCanSubmit = (
      applicationReady: boolean,
      declarationAccepted = true
  ): boolean => {
    // Restrict new submissions without affecting recovery
    if (
        !requiresRecovery &&
        (
            !restrictionVerified ||
            restrictedByExistingApplication
        )
    ) {
      return false;
    }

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

    restrictionVerified,
    restrictionCheckFailed,
    restrictedByExistingApplication,
    refreshApplicationRestriction,
  };
}
