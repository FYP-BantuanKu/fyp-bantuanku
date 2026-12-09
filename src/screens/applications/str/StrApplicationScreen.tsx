import { useCallback, useEffect, useState } from "react";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";

import { useTranslation } from "react-i18next";
import { Alert } from "react-native";

import {
  getStrApplicantReview,
  getStrExternalSubmissionState,
  submitStrApplication
} from "../../../services/applications/str/strApplicationService.ts";

import {
  getApplicationPreliminaryEligibility,
  persistApplicationEligibilityAssessment
} from "../../../services/applications/applicationEligibilityService";

import {
  getOrCreateStrApplication,
  getApplicationById
} from "../../../services/applications/applicationServices";

import {
  assessApplicantEligibility
} from "../../../services/eligibility/eligibility";

import type {
  StrApplicantReview,
  StrSubmissionResult
} from "../../../types/applications";

import useApplicationSections from "../../../hooks/applications/useApplicationSections";
import useApplicationSubmission from "../../../hooks/applications/useApplicationSubmission";
import { useApplicationSupportingDocuments } from "../../../hooks/applications/supportingDocs/useApplicationSupportingDocs";
import { useApplicationAutosaveNavigation } from "../../../hooks/applications/useApplicationAutosaveNavigation";
import { confirmApplicationSubmission } from "../../../utils/applications/confirmApplicationSubmission";

import ApplicationScreenLayout from "../../../components/applications/shared/ApplicationScreenLayout";
import ApplicationSummaryCard from "../../../components/applications/shared/ApplicationSummaryCard";
import ApplicantInformationSection from "../../../components/applications/shared/ApplicantInformationSection";
import ApplicationReadinessSection from "../../../components/applications/shared/ApplicationReadinessSection";
import SupportingDocumentsSection from "../../../components/applications/shared/SupportingDocumentsSection";
import PreliminaryEligibilitySection from "../../../components/applications/shared/PreliminaryEligibilitySection";
import SubmissionConfirmationSection from "../../../components/applications/shared/SubmissionConfirmationSection";
import ApplicationSubmissionActions from "../../../components/applications/shared/ApplicationSubmissionActions";
import ApplicationAutosaveIndicator from "../../../components/applications/shared/ApplicationAutosaveIndicator";
import ApplicationRestrictionNotice from "../../../components/applications/shared/ApplicationRestrictionNotice";

import {
  isExistingSubmission,
  isStrApplicantProfileComplete
} from "../../../utils/applications/applicationUtils";

import type { ApplicationsStackParamList } from "../../../types/tabNavigator";

type StrApplicationRoute = RouteProp<
    ApplicationsStackParamList,
    "StrApplication"
>;

export default function StrApplicationScreen() {
  const route = useRoute<StrApplicationRoute>();

  const applicationId = route.params?.applicationId;

  return (
      <StrApplicationContent
          key={applicationId ?? "new"}
          applicationId={applicationId}
      />
  );
}

function StrApplicationContent({
    applicationId
}: {
  applicationId?: string;
}) {
  const { t } = useTranslation();

  const submission = useApplicationSubmission<StrSubmissionResult>(getStrExternalSubmissionState);

  const {
    application,
    setApplication,
    confirmation,
    setExternalSubmissionState,
    preliminaryEligibility,
    setPreliminaryEligibility,

    loading,
    setLoading,
    submitting,
    setSubmitting,

    submissionStateVerified,
    setSubmissionStateVerified,
    error,
    setError,

    operationRef,
    applicationRef,

    busy,
    canEdit,
    alreadySubmitted,
    requiresRecovery,
    mode,
    getCanSubmit,
    refreshSubmissionState,
    applyConfirmation,
    applicationLocked,

    restrictionVerified,
    restrictionCheckFailed,
    restrictedByExistingApplication,
    refreshApplicationRestriction,
  } = submission;

  const sections = useApplicationSections({
    alreadySubmitted
  });

  const {
    showApplicantDetails,
    setShowApplicantDetails,
    showReadiness,
    setShowReadiness,
    showSupportingDocuments,
    setShowSupportingDocuments,
    showPreliminaryEligibility,
    setShowPreliminaryEligibility,
    showConfirmationDetails,
    setShowConfirmationDetails
  } = sections;

  const supportingDocuments = useApplicationSupportingDocuments({
    application,
    canEdit,
    busy,
    submissionStateVerified,
    applicationLocked,
    operationRef,
    refreshSubmissionState,
    setShowSupportingDocuments,
    refreshApplicationRestriction,
  });

  const {
    documents,
    selectedDocumentIds,
    savedDocumentIds,

    documentsLoading,
    documentsSaving,
    documentsLoaded,
    documentsBusy,
    documentsError,
    documentsHaveUnsavedChanges,
    documentsAutosaveStatus,

    loadApplicationSupportingDocuments,
    saveApplicationSupportingDocuments,

    flushDocumentsAutosave,
    retryDocumentsAutosave,
    waitForDocumentsAutosave,

    handleToggleDocument,
    handleRetrySupportingDocuments,
    handleRefresh
  } = supportingDocuments;

  const { leaving } = useApplicationAutosaveNavigation({
    hasUnsavedChanges: documentsHaveUnsavedChanges,
    isSaving: documentsSaving,
    busy: busy || documentsBusy,
    operationRef,
    flush: flushDocumentsAutosave,
  });

  const [applicant, setApplicant] =
      useState<StrApplicantReview | null>(null);

  // Load application details and supporting documents
  const loadApplication = useCallback(async () => {
    if (operationRef.current) {
      return;
    }

    operationRef.current = true;

    try {
      await waitForDocumentsAutosave();

      setLoading(true);
      setError(null);
      setSubmissionStateVerified(false);

      const existingApplicationId =
          applicationId ?? applicationRef.current?.id;

      const strApplication =
          existingApplicationId
              ? await getApplicationById(
                  existingApplicationId,
                  "STR"
              )
              : await getOrCreateStrApplication();

      applicationRef.current = strApplication;

      const [
        applicantReview,
        submissionState,
        eligibilitySnapshot
      ] = await Promise.all([
        getStrApplicantReview(
            strApplication.profileId
        ),

        getStrExternalSubmissionState(
            strApplication.id
        ),

        getApplicationPreliminaryEligibility(
            strApplication.id
        )
      ]);

      setApplication(strApplication);
      setApplicant(applicantReview);
      setExternalSubmissionState(submissionState);
      setPreliminaryEligibility(eligibilitySnapshot);

      // Verify restrictions for editable applications
      if (
          !isExistingSubmission(submissionState) &&
          strApplication.status !== "simulated_submitted"
      ) {
        await refreshApplicationRestriction(strApplication);
      }

      setSubmissionStateVerified(true);

      // Load documents independently of application details
      await loadApplicationSupportingDocuments(
          strApplication.id,
          strApplication.profileId
      );

      if (submissionState === "submitted") {
        const result = await submitStrApplication(
            strApplication.id
        );

        applyConfirmation(result, strApplication);
      }
    } catch (err) {
      setError(
          err instanceof Error
              ? err.message
              : "applications.str.messages.loadError"
      );

      setSubmissionStateVerified(false);
    } finally {
      operationRef.current = false;
      setLoading(false);
    }
  }, [
    applicationId,
    operationRef,
    applicationRef,
    setLoading,
    setError,
    setSubmissionStateVerified,
    setApplication,
    setExternalSubmissionState,
    setPreliminaryEligibility,
    applyConfirmation,
    loadApplicationSupportingDocuments,
    waitForDocumentsAutosave,
    refreshApplicationRestriction,
  ]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const profileComplete =
      isStrApplicantProfileComplete(applicant);

  const applicationReady =
      profileComplete &&
      applicant?.addressComplete === true &&
      applicant?.householdComplete &&
      applicant?.householdMembersComplete;

  const canSubmit =
      !leaving &&
      !documentsBusy &&
      !(applicationLocked && documentsHaveUnsavedChanges) &&
      getCanSubmit(
          applicationReady && documentsLoaded
      ) &&
      (requiresRecovery || documentsLoaded);

  // Retry failed supporting document persistence
  const handleRetryAutosave = async (): Promise<void> => {
    if (
        !application ||
        !canEdit ||
        documentsBusy ||
        leaving ||
        operationRef.current
    ) {
      return;
    }

    operationRef.current = true;

    try {
      const saved = await retryDocumentsAutosave();

      if (!saved) {
        await refreshSubmissionState(application.id);
      }
    } finally {
      operationRef.current = false;
    }
  };

  // Submit or recover the STR application
  const handleSubmit = async () => {
    if (
        !application ||
        !canSubmit ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    operationRef.current = true;

    try {
      setSubmitting(true);
      setError(null);

      const submissionState =
          await getStrExternalSubmissionState(
              application.id
          );

      setExternalSubmissionState(submissionState);
      setSubmissionStateVerified(true);

      // Prevent recovery from overwriting unsaved document selections
      if (
          isExistingSubmission(submissionState) &&
          documentsHaveUnsavedChanges
      ) {
        throw new Error(
            "applications.autosave.conflictDescription"
        );
      }

      if (!isExistingSubmission(submissionState)) {
        // Revalidate application restrictions before a new submission
        const restriction =
            await refreshApplicationRestriction(application);

        if (!restriction.verified) {
          throw new Error(
              "applications.restriction.verificationFailedDescription"
          );
        }

        if (restriction.blocked) {
          throw new Error(
              "applications.restriction.description"
          );
        }

        if (
            !applicationReady ||
            !documentsLoaded ||
            alreadySubmitted ||
            requiresRecovery
        ) {
          throw new Error(
              "applications.str.messages.missingInformation"
          );
        }

        // Save supporting documents before submission
        await saveApplicationSupportingDocuments(application.id);

        const assessment = await assessApplicantEligibility("STR");

        const snapshot =
            await persistApplicationEligibilityAssessment(
                application.id,
                assessment
            );

        setPreliminaryEligibility(snapshot);
        setShowPreliminaryEligibility(true);

        const requiresEligibilityNotice = snapshot.status !== "potentially_eligible";

        const confirmationDescription =
            requiresEligibilityNotice
                ? [
                  t(
                      `applications.eligibility.submissionConfirmation.${snapshot.status}`
                  ),
                  t(
                      "applications.eligibility.submissionConfirmation.disclaimer"
                  ),
                  t("applications.str.messages.confirmDescription"),
                ].join("\n\n")
                : t("applications.str.messages.confirmDescription");

        const submissionConfirmed =
            await confirmApplicationSubmission({
              title: requiresEligibilityNotice
                  ? t("applications.eligibility.submissionConfirmation.title")
                  : t("applications.str.messages.confirmTitle"),

              description: confirmationDescription,

              cancelLabel: t("applications.str.buttons.cancel"),

              confirmLabel: requiresEligibilityNotice
                  ? t("applications.eligibility.submissionConfirmation.proceed")
                  : t("applications.str.buttons.confirm"),
            });

        if (!submissionConfirmed) {
          return;
        }
      } else {
        const snapshot =
            await getApplicationPreliminaryEligibility(
                application.id
            );

        setPreliminaryEligibility(snapshot);
      }

      const result =
          await submitStrApplication(
              application.id
          );

      applyConfirmation(result, application);

      // Reload the saved documents after submission
      await loadApplicationSupportingDocuments(
          application.id,
          application.profileId
      );

      Alert.alert(
          t("applications.str.messages.successTitle"),
          t("applications.str.messages.successDescription", {
            referenceNo: result.referenceNo
          })
      );
    } catch (err) {
      const message =
          err instanceof Error
              ? err.message
              : "applications.str.messages.submissionError";

      const translatedMessage = t(message, {
        defaultValue: message
      });

      setError(message);

      await refreshSubmissionState(
          application.id
      );

      Alert.alert(
          t("applications.str.messages.submissionError"),
          translatedMessage
      );
    } finally {
      operationRef.current = false;
      setSubmitting(false);
    }
  };

  return (
      <ApplicationScreenLayout
          provider="str"
          loading={loading}
          error={error}
          onRefresh={() => handleRefresh(loadApplication)}
          refreshDisabled={busy || documentsBusy || leaving}
          autosaveIndicator={
              application &&
              (!applicationLocked || documentsHaveUnsavedChanges) && (
                  <ApplicationAutosaveIndicator
                      status={documentsAutosaveStatus}
                      onRetry={handleRetryAutosave}
                      disabled={
                          !canEdit ||
                          documentsBusy ||
                          leaving
                      }
                  />
              )
          }
          actions={
              mode !== "submitted" && (
                  <ApplicationSubmissionActions
                      provider="str"
                      mode={mode}
                      canSubmit={canSubmit}
                      submitting={submitting}
                      refreshing={loading}
                      saving={documentsBusy || leaving}
                      onSubmit={handleSubmit}
                  />
              )
          }
      >
        <ApplicationSummaryCard
            provider="str"
            application={application}
            confirmation={confirmation}
        />

        {application && !alreadySubmitted && !requiresRecovery && (
            <ApplicationRestrictionNotice
                restrictionVerified={restrictionVerified}
                restrictionCheckFailed={restrictionCheckFailed}
                restrictedByExistingApplication={restrictedByExistingApplication}
            />
        )}

        <SubmissionConfirmationSection
            provider="str"
            confirmation={confirmation}
            alreadySubmitted={alreadySubmitted}
            expanded={showConfirmationDetails}
            onExpandedChange={setShowConfirmationDetails}
        />

        {!alreadySubmitted && (
            <ApplicationReadinessSection
                provider="str"
                applicant={applicant}
                expanded={showReadiness}
                onExpandedChange={setShowReadiness}
            />
        )}

        <ApplicantInformationSection
            provider="str"
            applicant={applicant}
            expanded={showApplicantDetails}
            onExpandedChange={setShowApplicantDetails}
        />

        {application && (
            <SupportingDocumentsSection
                documents={documents}
                selectedDocumentIds={selectedDocumentIds}
                savedDocumentIds={savedDocumentIds}
                applicationLocked={applicationLocked}
                loading={documentsLoading}
                saving={documentsSaving}
                loaded={documentsLoaded}
                error={documentsError}
                canEdit={canEdit && !leaving}
                busy={
                    busy ||
                    documentsBusy ||
                    !submissionStateVerified ||
                    leaving
                }
                onToggleDocument={handleToggleDocument}
                onRetry={handleRetrySupportingDocuments}
                expanded={showSupportingDocuments}
                onExpandedChange={setShowSupportingDocuments}
            />
        )}

        {application && (
            <PreliminaryEligibilitySection
                provider="str"
                assessment={preliminaryEligibility}
                alreadySubmitted={alreadySubmitted}
                requiresRecovery={requiresRecovery}
                expanded={showPreliminaryEligibility}
                onExpandedChange={setShowPreliminaryEligibility}
            />
        )}
      </ApplicationScreenLayout>
  );
}
