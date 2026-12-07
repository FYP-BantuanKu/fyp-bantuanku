import {
  APPLICATION_STATUS_LABELS,
  EXTERNAL_PROVIDER_STATUS_LABELS,
  EXTERNAL_SUBMISSION_STATE_LABELS,
  EDITABLE_APPLICATION_STATUSES,
  SUPPORTED_APPLICATION_PROGRAM_CODES,
} from "../../constants/applications/applications";

import type {
  ApplicationStatus,
  ApplicationSummary,
  ExternalSubmissionState,
  StrApplicantReview,
} from "../../types/applications";

import { hasValue } from "../stringUtils.ts";

export type ApplicationSubmissionActionMode =
    | "submit"
    | "recover"
    | "submitted";

export type ApplicationFilter =
    | "all"
    | "in_progress"
    | "submitted";

export type ApplicationStatusVariant =
    | "default"
    | "info"
    | "success"
    | "warning"
    | "error";

export function isExistingSubmission(
    state: ExternalSubmissionState | null | undefined
): boolean {
  return (
      state === "pending" ||
      state === "unknown" ||
      state === "submitted"
  );
}

export function isSubmissionRecoveryRequired(
    state: ExternalSubmissionState | null | undefined
): boolean {
  return (
      state === "pending" ||
      state === "unknown"
  );
}

export function isApplicationSubmitted(
    status: ApplicationStatus | null | undefined,
    submissionState?: ExternalSubmissionState | null
): boolean {
  return (
      status === "simulated_submitted" ||
      submissionState === "submitted"
  );
}

export function isApplicationEditable(
    status: ApplicationStatus,
    submissionState?: ExternalSubmissionState | null
): boolean {
  return (
      EDITABLE_APPLICATION_STATUSES.includes(status) &&
      !isExistingSubmission(submissionState)
  );
}

export function getApplicationSubmissionActionMode(
    alreadySubmitted: boolean,
    requiresRecovery: boolean,
    hasConfirmation: boolean
): ApplicationSubmissionActionMode {
  if (requiresRecovery && !hasConfirmation) {
    return "recover";
  }

  if (alreadySubmitted) {
    return "submitted";
  }

  return "submit";
}

export type ApplicationSubmissionAvailability = {
  hasApplication: boolean;
  submissionStateVerified: boolean;
  busy: boolean;
  requiresRecovery: boolean;
  alreadySubmitted: boolean;
  hasConfirmation: boolean;
  applicationReady: boolean;
  declarationAccepted?: boolean;
};

export function canSubmitApplication({
    hasApplication,
    submissionStateVerified,
    busy,
    requiresRecovery,
    alreadySubmitted,
    hasConfirmation,
    applicationReady,
    declarationAccepted = true
}: ApplicationSubmissionAvailability): boolean {
  if (
      !hasApplication ||
      !submissionStateVerified ||
      busy
  ) {
    return false;
  }

  if (requiresRecovery) {
    return !hasConfirmation;
  }

  return (
      !alreadySubmitted &&
      applicationReady &&
      declarationAccepted
  );
}

export function isStrApplicantProfileComplete(
    applicant: StrApplicantReview | null
): boolean {
  return (
      !!applicant &&
      hasValue(applicant.fullName) &&
      hasValue(applicant.identificationNo) &&
      hasValue(applicant.dateOfBirth) &&
      hasValue(applicant.citizenship)
  );
}

// Resolve the displayed application status
export function getApplicationStatusLabel(
    application: ApplicationSummary
): string {
  const externalSubmission = application.externalSubmission;

  if (!externalSubmission) {
    return APPLICATION_STATUS_LABELS[application.status];
  }

  if (
      externalSubmission.submissionState === "submitted" &&
      externalSubmission.providerStatus
  ) {
    return EXTERNAL_PROVIDER_STATUS_LABELS[
        externalSubmission.providerStatus
        ];
  }

  return EXTERNAL_SUBMISSION_STATE_LABELS[
      externalSubmission.submissionState
      ];
}

// Resolve the semantic badge variant
export function getApplicationStatusVariant(
    application: ApplicationSummary
): ApplicationStatusVariant {
  const externalSubmission = application.externalSubmission;

  if (!externalSubmission) {
    switch (application.status) {
      case "draft":
        return "default";

      case "ready_for_review":
        return "warning";

      case "in_progress":
      case "simulated_submitted":
        return "info";
    }
  }

  switch (externalSubmission?.submissionState) {
    case "pending":
    case "unknown":
      return "warning";

    case "failed":
      return "error";

    case "submitted":
      switch (externalSubmission.providerStatus) {
        case "approved":
          return "success";

        case "rejected":
          return "error";

        case "cancelled":
          return "default";

        case "additional_information_required":
          return "warning";

        default:
          return "info";
      }

    default:
      return "default";
  }
}

// Resolve the timestamp associated with the displayed status
export function getApplicationUpdatedAt(
    application: ApplicationSummary
): string {
  const externalSubmission = application.externalSubmission;

  if (externalSubmission?.submissionState === "submitted") {
    return (
        externalSubmission.providerUpdatedAt ??
        externalSubmission.submittedAt ??
        application.updatedAt
    );
  }

  return application.updatedAt;
}

// Group applications according to their submission state
export function getApplicationFilterCategory(
    application: ApplicationSummary
): Exclude<ApplicationFilter, "all"> {
  const submissionState =
      application.externalSubmission?.submissionState;

  if (submissionState) {
    return submissionState === "submitted"
        ? "submitted"
        : "in_progress";
  }

  return isApplicationSubmitted(application.status)
      ? "submitted"
      : "in_progress";
}

// Filter applications and display the latest updates first
export function filterApplications(
    applications: readonly ApplicationSummary[],
    filter: ApplicationFilter
): ApplicationSummary[] {
  return applications
      .filter(application =>
          filter === "all" ||
          getApplicationFilterCategory(application) === filter
      )
      .sort((first, second) =>
          new Date(getApplicationUpdatedAt(second)).getTime() -
          new Date(getApplicationUpdatedAt(first)).getTime()
      );
}

// Determine whether the programme has a supported application screen
export function canOpenApplication(
    application: ApplicationSummary
): boolean {
  const programCode = application.programCode
      .trim()
      .toUpperCase();

  return SUPPORTED_APPLICATION_PROGRAM_CODES.some(
      code => code === programCode
  );
}

// Resolve the action available for the current application
export function getApplicationActionLabel(
    application: ApplicationSummary
): string {
  const submissionState =
      application.externalSubmission?.submissionState;

  if (submissionState === "pending") {
    return "applications.actions.checkSubmission";
  }

  if (submissionState === "unknown") {
    return "applications.actions.recoverSubmission";
  }

  if (
      isApplicationSubmitted(
          application.status,
          submissionState
      )
  ) {
    return "applications.actions.viewApplication";
  }

  if (
      isApplicationEditable(
          application.status,
          submissionState
      )
  ) {
    return "applications.actions.resumeApplication";
  }

  return "applications.actions.viewApplication";
}
