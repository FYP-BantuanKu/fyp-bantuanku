import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";

import {
  getJkmApplicantReview,
  getJkmExternalSubmissionState,
  submitJkmApplication
} from "../../../services/applications/jkm/jkmApplicationService.ts";

import {
  buildPrefilledJkmApplicationData,
  getJkmApplicationData,
  saveJkmApplicationData
} from "../../../services/applications/jkm/jkmApplicationDataService";

import {
  getApplicationPreliminaryEligibility,
  persistApplicationEligibilityAssessment
} from "../../../services/applications/applicationEligibilityService";

import {
  getOrCreateJkmApplication,
  getApplicationById
} from "../../../services/applications/applicationServices";

import {
  assessApplicantEligibility
} from "../../../services/eligibility/eligibility";

import type {
  JkmApplicantReview,
  JkmApplicationDraftData,
  JkmProgramCode,
  JkmSubmissionResult
} from "../../../types/applications";

import useApplicationSections from "../../../hooks/applications/useApplicationSections";
import useApplicationSubmission from "../../../hooks/applications/useApplicationSubmission";
import { useApplicationSupportingDocuments } from "../../../hooks/applications/supportingDocs/useApplicationSupportingDocs";

import { useApplicationAutosave } from "../../../hooks/applications/useApplicationAutosave";
import { areJkmApplicationDraftsEqual } from "../../../utils/applications/applicationAutosaveUtils";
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
import ApplicationDeclaration from "../../../components/applications/shared/ApplicationDeclaration";
import ApplicationAutosaveIndicator from "../../../components/applications/shared/ApplicationAutosaveIndicator";
import ApplicationRestrictionNotice from "../../../components/applications/shared/ApplicationRestrictionNotice";

import type { ApplicationAutosaveStatus } from "../../../types/applicationAutosave";

import JkmProgramSpecificSection from "../../../components/applications/jkm/JkmProgramSpecificSection";

import ApplicationAlert from "../../../components/ui/Alert";

import {
  isApplicationSubmitted,
  isExistingSubmission,
} from "../../../utils/applications/applicationUtils";

import { getSavedEligibilityAnswers } from "../../../services/eligibility/eligibilityQuestionnaireService";

import type { ProgramEligibilityAnswers } from "../../../services/eligibility/eligibilityDataService";

interface JkmApplicationScreenProps {
  programCode?: JkmProgramCode;
  applicationId?: string;
}

export default function JkmApplicationScreen({
    programCode = "BA",
    applicationId
}: JkmApplicationScreenProps) {
  return (
      <JkmApplicationContent
          key={`${programCode}:${applicationId ?? "new"}`}
          programCode={programCode}
          applicationId={applicationId}
      />
  );
}

function JkmApplicationContent({
    programCode,
    applicationId
}: {
  programCode: JkmProgramCode;
  applicationId?: string;
}) {
  const { t } = useTranslation();

  const submission = useApplicationSubmission<JkmSubmissionResult>(getJkmExternalSubmissionState);

  const {
    application,
    setApplication,
    confirmation,
    externalSubmissionState,
    setExternalSubmissionState,
    preliminaryEligibility,
    setPreliminaryEligibility,

    loading,
    setLoading,
    saving,
    setSaving,
    submitting,
    setSubmitting,

    submissionStateVerified,
    setSubmissionStateVerified,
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
    setShowConfirmationDetails,
    showProgramSpecificData,
    setShowProgramSpecificData
  } = sections;

  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  const supportingDocuments = useApplicationSupportingDocuments({
    application,
    canEdit,
    busy,
    submissionStateVerified,
    applicationLocked,
    operationRef,
    refreshSubmissionState,
    setShowSupportingDocuments,
    onSelectionChange: () => setDeclarationAccepted(false),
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
    waitForDocumentsAutosave,

    handleToggleDocument,
    handleRetrySupportingDocuments,
  } = supportingDocuments;

  const [applicant, setApplicant] = useState<JkmApplicantReview | null>(null);
  const [applicationData, setApplicationData] = useState<JkmApplicationDraftData | null>(null);
  const latestApplicationDataRef = useRef<JkmApplicationDraftData | null>(null);

  // Persist program-specific draft data
  const persistProgramSpecificData = useCallback(
      async (data: JkmApplicationDraftData | null): Promise<void> => {
        const currentApplication = applicationRef.current;

        if (!currentApplication || !data) {
          throw new Error(
              "Application draft data is unavailable."
          );
        }

        await saveJkmApplicationData(
            currentApplication.id,
            data
        );
      },
      [applicationRef]
  );

  const {
    status: programDataAutosaveStatus,
    hasUnsavedChanges: programDataHasUnsavedChanges,
    isSaving: programDataAutosaving,

    initialize: initializeProgramDataAutosave,
    update: updateProgramDataAutosave,
    flush: flushProgramDataAutosave,
    waitForPendingSave: waitForProgramDataAutosave,
  } = useApplicationAutosave<JkmApplicationDraftData | null>({
    enabled:
        !!application &&
        submissionStateVerified &&
        !applicationLocked &&
        !loading,

    onSave: persistProgramSpecificData,
    isEqual: areJkmApplicationDraftsEqual,
  });

  // Flush both application autosave queues
  const flushApplicationAutosave = useCallback(
      async (): Promise<boolean> => {
        const results = await Promise.all([
          flushProgramDataAutosave(),
          flushDocumentsAutosave(),
        ]);

        return results.every((saved) => saved);
      },
      [
        flushProgramDataAutosave,
        flushDocumentsAutosave,
      ]
  );

  const applicationHasUnsavedChanges =
      programDataHasUnsavedChanges ||
      documentsHaveUnsavedChanges;

  const { leaving } = useApplicationAutosaveNavigation({
    hasUnsavedChanges: applicationHasUnsavedChanges,

    isSaving:
        programDataAutosaving ||
        documentsSaving,

    busy: busy || documentsBusy,

    operationRef,
    flush: flushApplicationAutosave,
  });

  // Combine program-specific and supporting document autosave statuses
  const autosaveStatuses = [
    programDataAutosaveStatus,
    documentsAutosaveStatus,
  ];

  const applicationAutosaveStatus: ApplicationAutosaveStatus =
      autosaveStatuses.includes("error")
          ? "error"
          : autosaveStatuses.includes("saving")
              ? "saving"
              : autosaveStatuses.includes("pending") ||
              programDataHasUnsavedChanges ||
              documentsHaveUnsavedChanges
                  ? "pending"
                  : autosaveStatuses.includes("saved")
                      ? "saved"
                      : "idle";

  const loadApplication = useCallback(async () => {
    if (operationRef.current) {
      return;
    }

    operationRef.current = true;

    try {
      await Promise.all([
        waitForProgramDataAutosave(),
        waitForDocumentsAutosave(),
      ]);

      setLoading(true);
      setError(null);
      setSubmissionStateVerified(false);
      latestApplicationDataRef.current = null;

      const existingApplicationId = applicationId ?? applicationRef.current?.id;

      const jkmApplication =
          existingApplicationId
              ? await getApplicationById(
                  existingApplicationId,
                  programCode
              )
              : await getOrCreateJkmApplication(programCode);

      applicationRef.current = jkmApplication;

      const [
        applicantReview,
        submissionState,
        eligibilitySnapshot,
        savedApplicationData
      ] = await Promise.all([
        getJkmApplicantReview(
            jkmApplication.profileId,
            programCode
        ),

        getJkmExternalSubmissionState(
            jkmApplication.id
        ),

        getApplicationPreliminaryEligibility(
            jkmApplication.id
        ),

        getJkmApplicationData(
            jkmApplication.id
        )
      ]);

      setApplication(jkmApplication);
      setApplicant(applicantReview);
      setExternalSubmissionState(submissionState);
      setPreliminaryEligibility(eligibilitySnapshot);

      // Determine whether the application can be edited
      let canInitializeApplication = false;

      if (
          !isExistingSubmission(submissionState) &&
          jkmApplication.status !== "simulated_submitted"
      ) {
        const restriction =
            await refreshApplicationRestriction(jkmApplication);

        canInitializeApplication =
            restriction.verified &&
            !restriction.blocked;
      }

      // Preserve existing data without initializing restricted drafts
      const initializedApplicationData =
          savedApplicationData ??
          (
              canInitializeApplication
                  ? await buildPrefilledJkmApplicationData(programCode)
                  : null
          );

      latestApplicationDataRef.current = initializedApplicationData;
      setApplicationData(initializedApplicationData);

      // Establish the persisted baseline
      initializeProgramDataAutosave(savedApplicationData);

      // Schedule persistence of newly prefilled application data
      if (
          canInitializeApplication &&
          initializedApplicationData &&
          !savedApplicationData
      ) {
        updateProgramDataAutosave(
            initializedApplicationData
        );
      }

      setDeclarationAccepted(false);
      setSubmissionStateVerified(true);

      // Load supporting documents
      await loadApplicationSupportingDocuments(
          jkmApplication.id,
          jkmApplication.profileId
      );

      if (submissionState === "submitted") {
        const result = await submitJkmApplication(
            jkmApplication.id,
            programCode
        );

        applyConfirmation(result, jkmApplication);
      }
    } catch (err) {
      setError(
          err instanceof Error
              ? err.message
              : "applications.jkm.messages.loadError"
      );

      setSubmissionStateVerified(false);
    } finally {
      operationRef.current = false;
      setLoading(false);
    }
  }, [
    programCode,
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
    initializeProgramDataAutosave,
    updateProgramDataAutosave,
    waitForProgramDataAutosave,
    waitForDocumentsAutosave,
    refreshApplicationRestriction,
  ]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);


  const baData =
      applicationData?.programCode === "BA"
          ? applicationData.programSpecificData
          : null;

  const batData =
      applicationData?.programCode === "BAT"
          ? applicationData.programSpecificData
          : null;

  const bptData =
      applicationData?.programCode === "BPT"
          ? applicationData.programSpecificData
          : null;

  const bweData =
      applicationData?.programCode === "BWE"
          ? applicationData.programSpecificData
          : null;

  // BA program-specific validation
  const baDataComplete =
      !!baData &&
      typeof baData.receivesOtherJkmMonthlyAssistance === "boolean" &&
      (
          baData.receivesOtherJkmMonthlyAssistance
              ? !!baData.currentJkmAssistanceProgram?.trim()
              : !baData.currentJkmAssistanceProgram?.trim()
      ) &&
      (
          baData.additionalCircumstances?.otherCircumstances !== true ||
          !!baData.additionalCircumstances.description?.trim()
      );

  // BAT beneficiary validation
  const batBeneficiary = batData?.beneficiary;

  const batBeneficiaryTypeValid =
      batBeneficiary?.type === "applicant" ||
      batBeneficiary?.type === "dependent";

  const batBeneficiaryIdentificationNo =
      batBeneficiary?.identificationNo?.replace(/\D/g, "") ?? "";

  const applicantIdentificationNo =
      applicant?.identificationNo?.replace(/\D/g, "") ?? "";

  const batDependentIdentificationValid =
      !batBeneficiaryIdentificationNo ||
      (
          batBeneficiaryIdentificationNo.length === 12 &&
          batBeneficiaryIdentificationNo !== applicantIdentificationNo
      );

  const batBeneficiaryComplete =
      batBeneficiaryTypeValid &&
      (
          batBeneficiary?.type === "applicant" ||
          (
              batBeneficiary?.type === "dependent" &&
              !!batBeneficiary.fullName?.trim() &&
              !!batBeneficiary.relationshipToApplicant?.trim() &&
              batDependentIdentificationValid
          )
      );

  // BAT dependent health validation
  const batTreatmentStartDate =
      batBeneficiary?.health?.treatmentStartDate?.trim() ?? "";

  const batTreatmentStartDateValid =
      !batTreatmentStartDate ||
      (
          /^\d{4}-\d{2}-\d{2}$/.test(batTreatmentStartDate) &&
          Number.isFinite(Date.parse(batTreatmentStartDate)) &&
          new Date(batTreatmentStartDate)
              .toISOString()
              .slice(0, 10) === batTreatmentStartDate
      );

  const batBeneficiaryHealthComplete =
      batBeneficiary?.type !== "dependent" ||
      batTreatmentStartDateValid;

  // BAT equipment validation
  const batEquipment = batData?.equipment;

  const batEstimatedCost = batEquipment?.estimatedCost;

  const batEstimatedCostValid =
      batEstimatedCost === null ||
      batEstimatedCost === undefined ||
      (
          typeof batEstimatedCost === "number" &&
          Number.isFinite(batEstimatedCost) &&
          batEstimatedCost >= 0
      );

  const batRequiresAdditionalJustification =
      typeof batEstimatedCost === "number" &&
      batEstimatedCost > 20000;

  const batEquipmentComplete =
      !!batEquipment?.equipmentType?.trim() &&
      !!batEquipment.equipmentDescription?.trim() &&
      !!batEquipment.purpose?.trim() &&
      batEstimatedCostValid &&
      (
          !batRequiresAdditionalJustification ||
          !!batData?.additionalJustification?.trim()
      );

  // BAT recommendation validation
  const batRecommendation = batData?.recommendation;

  const batRecommendingAuthority = batRecommendation?.recommendingAuthority;

  const batRecommendingAuthorityValid =
      batRecommendingAuthority === "medical_officer" ||
      batRecommendingAuthority === "jkm_officer" ||
      batRecommendingAuthority === "other";

  const batRecommendationComplete =
      (
          batRecommendingAuthority === null ||
          batRecommendingAuthority === undefined ||
          batRecommendingAuthorityValid
      ) &&
      (
          batRecommendation?.recommendationAvailable !== true ||
          batRecommendingAuthorityValid
      ) &&
      (
          batRecommendingAuthority !== "other" ||
          !!batRecommendation?.recommendationDetails?.trim()
      );

  // BAT program-specific validation
  const batDataComplete =
      !!batData &&
      batBeneficiaryComplete &&
      batBeneficiaryHealthComplete &&
      batEquipmentComplete &&
      batRecommendationComplete;

  // BPT application pathway validation
  const bptApplicationPathway = bptData?.applicationPathway;

  const bptIsCaregiverApplication =
      bptApplicationPathway === "caregiver";

  const bptIsNonBedriddenPatientApplication =
      bptApplicationPathway === "non_bedridden_patient";

  const bptIsBedriddenPatientApplication =
      bptApplicationPathway ===
      "bedridden_patient_without_eligible_caregiver";

  const bptIsSelfApplication =
      bptIsNonBedriddenPatientApplication ||
      bptIsBedriddenPatientApplication;

  const bptApplicationPathwayValid =
      bptIsCaregiverApplication ||
      bptIsSelfApplication;

  // BPT patient information validation
  const bptPatient = bptData?.patient;

  const bptPatientIdentificationNo =
      bptPatient?.identificationNo?.trim() ?? "";

  const bptPatientIdentificationNormalized =
      bptPatientIdentificationNo
          .replace(/[\s-]/g, "")
          .toUpperCase();

  const bptApplicantIdentificationNormalized =
      applicant?.identificationNo
          ?.replace(/[\s-]/g, "")
          .toUpperCase() ?? "";

  const bptPatientCitizenshipValid =
      bptPatient?.citizenship === "Malaysian" ||
      bptPatient?.citizenship === "Non-Malaysian";

  const bptPatientResidenceValid =
      bptPatient?.residenceCountry === "Malaysia" ||
      bptPatient?.residenceCountry === "Other";

  const bptRelationshipTypes = [
    "spouse",
    "child",
    "parent",
    "sibling",
    "grandchild",
    "grandparent",
    "other",
  ];

  const bptPatientRelationshipValid =
      bptRelationshipTypes.includes(
          bptPatient?.relationshipToApplicant ?? ""
      );

  const bptPatientIdentificationValid =
      !!bptPatientIdentificationNormalized &&
      bptPatientIdentificationNormalized !==
      bptApplicantIdentificationNormalized &&
      (
          bptPatient?.citizenship === "Malaysian"
              ? /^\d{12}$/.test(
                  bptPatientIdentificationNormalized
              )
              : /^[A-Z0-9]{1,30}$/.test(
                  bptPatientIdentificationNormalized
              )
      );

  const bptPatientInformationComplete =
      !!bptPatient &&
      (
          (
              bptIsCaregiverApplication &&
              !!bptPatient.fullName?.trim() &&
              bptPatientIdentificationValid &&
              bptPatientCitizenshipValid &&
              bptPatientResidenceValid &&
              bptPatientRelationshipValid
          ) ||
          (
              bptIsSelfApplication &&
              bptPatient.relationshipToApplicant === "self"
          )
      );

  // BPT patient health validation
  const bptRequiresOkuDeclaration =
      bptIsCaregiverApplication ||
      bptIsBedriddenPatientApplication;

  const bptOkuDeclarationComplete =
      !bptRequiresOkuDeclaration ||
      typeof bptPatient?.isOku === "boolean";

  const bptOkuRegistrationComplete =
      bptPatient?.isOku !== true ||
      typeof bptPatient.okuRegistered === "boolean";

  const bptChronicIllnessDeclarationComplete =
      typeof bptPatient?.hasChronicIllness === "boolean";

  const bptBedriddenDeclarationComplete =
      typeof bptPatient?.isBedridden === "boolean";

  const bptContinuousTreatmentDeclarationComplete =
      !bptIsNonBedriddenPatientApplication ||
      typeof bptPatient?.requiresContinuousTreatment === "boolean";

  // BPT date validation
  const bptToday = new Date();

  const bptTodayDate = [
    bptToday.getFullYear(),
    String(bptToday.getMonth() + 1).padStart(2, "0"),
    String(bptToday.getDate()).padStart(2, "0"),
  ].join("-");

  const isValidBptDate = (value: string): boolean =>
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value)
          .toISOString()
          .slice(0, 10) === value &&
      value >= "1900-01-01" &&
      value <= bptTodayDate;

  const bptTreatmentStartDate =
      bptPatient?.treatmentStartDate?.trim() ?? "";

  const bptTreatmentStartDateRequired =
      bptIsNonBedriddenPatientApplication &&
      bptPatient?.requiresContinuousTreatment === true;

  const bptTreatmentStartDateValid =
      bptPatient?.requiresContinuousTreatment !== true
          ? !bptTreatmentStartDate
          : bptTreatmentStartDate
              ? isValidBptDate(bptTreatmentStartDate)
              : !bptTreatmentStartDateRequired;

  const bptPatientHealthComplete =
      bptOkuDeclarationComplete &&
      bptOkuRegistrationComplete &&
      bptChronicIllnessDeclarationComplete &&
      bptBedriddenDeclarationComplete &&
      bptContinuousTreatmentDeclarationComplete &&
      bptTreatmentStartDateValid;

  // BPT caregiver validation
  const bptCaregiver = bptData?.caregiver;

  const bptCaregiverCitizenshipValid =
      bptCaregiver?.citizenship === "Malaysian" ||
      bptCaregiver?.citizenship === "Non-Malaysian";

  const bptCaregiverRelationshipValid =
      bptRelationshipTypes.includes(
          bptCaregiver?.relationship ?? ""
      );

  const bptCaregiverIdentificationNo =
      bptCaregiver?.identificationNo?.trim() ?? "";

  const bptCaregiverIdentificationNormalized =
      bptCaregiverIdentificationNo
          .replace(/[\s-]/g, "")
          .toUpperCase();

  const bptCaregiverIdentificationValid =
      !bptCaregiverIdentificationNo ||
      (
          !!bptCaregiverIdentificationNormalized &&
          bptCaregiverIdentificationNormalized !==
          bptApplicantIdentificationNormalized &&
          (
              bptCaregiver?.citizenship === "Malaysian"
                  ? /^\d{12}$/.test(
                      bptCaregiverIdentificationNormalized
                  )
                  : /^[A-Z0-9]{1,30}$/.test(
                      bptCaregiverIdentificationNormalized
                  )
          )
      );

  const bptEligiblePersonsCaredFor = bptCaregiver?.eligiblePersonsCaredFor;

  const bptEligiblePersonsCaredForValid =
      typeof bptEligiblePersonsCaredFor === "number" &&
      Number.isSafeInteger(bptEligiblePersonsCaredFor) &&
      bptEligiblePersonsCaredFor > 0;

  // BPT caregiver application
  const bptCaregiverApplicationComplete =
      bptPatient?.hasCaregiver === true &&
      !!bptCaregiver &&
      typeof bptCaregiver.providesIntensiveCare === "boolean" &&
      bptEligiblePersonsCaredForValid &&
      bptData?.reasonForSelfApplication == null;

  // BPT non-bedridden patient caregiver arrangement
  const bptNonBedriddenCaregiverComplete =
      bptData?.reasonForSelfApplication == null &&
      (
          bptPatient?.hasCaregiver === true
              ? (
                  !!bptCaregiver &&
                  bptCaregiverCitizenshipValid &&
                  bptCaregiverRelationshipValid &&
                  bptCaregiverIdentificationValid
              )
              : bptCaregiver == null
      );

  // BPT bedridden patient self-application
  const bptSelfApplicationReason =
      bptData?.reasonForSelfApplication;

  const bptBedriddenCaregiverComplete =
      (
          bptSelfApplicationReason === "no_caregiver" &&
          bptPatient?.hasCaregiver === false &&
          bptCaregiver == null
      ) ||
      (
          bptSelfApplicationReason === "non_malaysian_caregiver" &&
          bptPatient?.hasCaregiver === true &&
          !!bptCaregiver?.fullName?.trim() &&
          bptCaregiver.citizenship === "Non-Malaysian" &&
          bptCaregiverRelationshipValid &&
          bptCaregiverIdentificationValid
      );

  const bptCaregiverComplete =
      bptIsCaregiverApplication
          ? bptCaregiverApplicationComplete
          : bptIsNonBedriddenPatientApplication
              ? bptNonBedriddenCaregiverComplete
              : bptIsBedriddenPatientApplication
                  ? bptBedriddenCaregiverComplete
                  : false;

  // BPT medical confirmation validation
  const bptMedicalConfirmation =
      bptData?.medicalConfirmation;

  const bptMedicalConfirmationDate =
      bptMedicalConfirmation
          ?.medicalConfirmationDate?.trim() ?? "";

  const bptMedicalConfirmationDateValid =
      bptMedicalConfirmation?.medicalConfirmationAvailable === true
          ? isValidBptDate(bptMedicalConfirmationDate)
          : !bptMedicalConfirmationDate;

  const bptMedicalConfirmationComplete =
      typeof bptMedicalConfirmation
          ?.medicalConfirmationAvailable === "boolean" &&
      bptMedicalConfirmationDateValid;

  // BPT program-specific validation
  const bptDataComplete =
      !!bptData &&
      bptApplicationPathwayValid &&
      bptPatientInformationComplete &&
      bptPatientHealthComplete &&
      bptCaregiverComplete &&
      bptMedicalConfirmationComplete;

  // Temporary BPT patient information diagnostics
  if (__DEV__ && bptData && !loading) {
    console.log("[BPT Patient Information]", {
      pathway: bptApplicationPathway,

      patientExists: !!bptPatient,

      fullNameValid: !!bptPatient?.fullName?.trim(),

      identificationProvided:
          !!bptPatientIdentificationNormalized,

      identificationLength:
      bptPatientIdentificationNormalized.length,

      identificationMatchesApplicant:
          bptPatientIdentificationNormalized ===
          bptApplicantIdentificationNormalized,

      identificationValid:
      bptPatientIdentificationValid,

      citizenshipValid:
      bptPatientCitizenshipValid,

      residenceValid:
      bptPatientResidenceValid,

      relationshipValid:
      bptPatientRelationshipValid,

      complete:
      bptPatientInformationComplete,
    });
  }

// BWE children declaration validation
  const bweChildrenDeclarationComplete =
      typeof bweData?.hasChildren === "boolean";

  const bweHasNoChildren =
      bweData?.hasChildren === false;

// BWE family and caregiver support validation
  const bweFamilySupportComplete =
      !bweHasNoChildren ||
      (
          typeof bweData?.livesWithFamilyOrCaregiver === "boolean" &&
          typeof bweData?.dependsOnFamilyOrCaregiver === "boolean"
      );

  const bweHasFamilyOrCaregiverSupport =
      bweData?.livesWithFamilyOrCaregiver === true ||
      bweData?.dependsOnFamilyOrCaregiver === true;

  const bweRequiresSupportingHouseholdInformation =
      bweHasNoChildren &&
      bweHasFamilyOrCaregiverSupport;

// BWE supporting household income validation
  const bweSupportingHouseholdMonthlyIncome =
      bweData?.familyOrCaregiverMonthlyIncome;

  const bweSupportingHouseholdMonthlyIncomeValid =
      typeof bweSupportingHouseholdMonthlyIncome === "number" &&
      Number.isFinite(bweSupportingHouseholdMonthlyIncome) &&
      bweSupportingHouseholdMonthlyIncome >= 0;

  // BWE supporting household size validation
  const bweSupportingHouseholdSize =
      bweData?.familyOrCaregiverHouseholdSize;

  const bweSupportingHouseholdSizeValid =
      typeof bweSupportingHouseholdSize === "number" &&
      Number.isSafeInteger(bweSupportingHouseholdSize) &&
      bweSupportingHouseholdSize >= 1;

  const bweSupportingHouseholdComplete =
      !bweRequiresSupportingHouseholdInformation ||
      (
          bweSupportingHouseholdMonthlyIncomeValid &&
          bweSupportingHouseholdSizeValid
      );

  // BWE institutional residence validation
  const bweInstitutionalResidenceComplete = typeof bweData?.isInInstitution === "boolean";
  const bweInstitutionType = bweData?.institutionType;

  const bweInstitutionTypeValid =
      bweInstitutionType === "jkm_institution" ||
      bweInstitutionType === "day_care_centre" ||
      bweInstitutionType === "residential_care_centre" ||
      bweInstitutionType === "other";

  const bweInstitutionTypeComplete = bweData?.isInInstitution !== true || bweInstitutionTypeValid;

  // BWE care centre declaration validation
  const bweIsCareCentre = bweInstitutionType === "day_care_centre" || bweInstitutionType === "residential_care_centre";
  const bweRequiresCareCentreInformation = bweData?.isInInstitution === true && bweIsCareCentre;

  const bweCareCentreInformationComplete =
      !bweRequiresCareCentreInformation ||
      (
          typeof bweData?.careCentreReceivesRationGrant === "boolean" &&
          typeof bweData?.careCentreProvidesFreeServices === "boolean"
      );

  // BWE special consideration validation
  const bweSpecialConsiderationDeclarationComplete = typeof bweData?.specialConsiderationRequested === "boolean";
  const bweSpecialConsiderationReasonComplete = bweData?.specialConsiderationRequested !== true || !!bweData.specialConsiderationReason?.trim();

  // BWE additional declaration length validation
  const bweIncomeDeclarationDetailsValid = (bweData?.incomeDeclarationDetails?.length ?? 0) <= 3000;
  const bweSpecialConsiderationReasonValid = bweData?.specialConsiderationRequested !== true || (bweData.specialConsiderationReason?.length ?? 0) <= 3000;

  // BWE program-specific validation
  const bweDataComplete =
      !!bweData &&
      bweChildrenDeclarationComplete &&
      bweFamilySupportComplete &&
      bweSupportingHouseholdComplete &&
      bweInstitutionalResidenceComplete &&
      bweInstitutionTypeComplete &&
      bweCareCentreInformationComplete &&
      bweSpecialConsiderationDeclarationComplete &&
      bweSpecialConsiderationReasonComplete &&
      bweIncomeDeclarationDetailsValid &&
      bweSpecialConsiderationReasonValid;

  // Determine program-specific application readiness
  const programSpecificDataComplete =
      applicationData?.programCode === "BA"
          ? baDataComplete
          : applicationData?.programCode === "BAT"
              ? batDataComplete
              : applicationData?.programCode === "BPT"
                  ? bptDataComplete
                  : applicationData?.programCode === "BWE"
                      ? bweDataComplete
                      : false;

  const applicationReady =
      applicant?.profileReady === true &&
      programSpecificDataComplete;

  const canSubmit =
      !leaving &&
      !documentsBusy &&
      !(applicationLocked && applicationHasUnsavedChanges) &&
      getCanSubmit(
          applicationReady && documentsLoaded,
          declarationAccepted
      ) &&
      (requiresRecovery || documentsLoaded);

  const handleProgramSpecificDataChange = (
      data: JkmApplicationDraftData
  ) => {
    if (
        !canEdit ||
        documentsBusy ||
        operationRef.current ||
        data.programCode !== programCode
    ) {
      return;
    }

    if (
        areJkmApplicationDraftsEqual(
            latestApplicationDataRef.current,
            data
        )
    ) {
      return;
    }

    latestApplicationDataRef.current = data;

    setApplicationData(data);
    setDeclarationAccepted(false);

    updateProgramDataAutosave(data);
  };

  // Update declaration acceptance
  const handleDeclarationChange = (
      accepted: boolean
  ) => {
    if (
        !canEdit ||
        !documentsLoaded ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    setDeclarationAccepted(accepted);
  };

  // Refresh without silently discarding unsaved application changes
  const handleApplicationRefresh = async (): Promise<void> => {
    if (
        busy ||
        documentsBusy ||
        leaving ||
        operationRef.current
    ) {
      return;
    }

    operationRef.current = true;

    try {
      setSaving(true);

      if (application && applicationHasUnsavedChanges) {
        if (applicationLocked) {
          const result = await refreshSubmissionState(application.id);

          if (!result.verified) {
            Alert.alert(
                t("applications.jkm.messages.attentionRequired"),
                t("applications.autosave.saveFailed")
            );

            return;
          }

          let externallyLocked =
              isExistingSubmission(result.state) ||
              isApplicationSubmitted(application.status, result.state);

          if (!externallyLocked) {
            const restriction =
                await refreshApplicationRestriction(application);

            if (!restriction.verified) {
              Alert.alert(
                  t("applications.restriction.verificationFailedTitle"),
                  t("applications.restriction.verificationFailedDescription")
              );

              return;
            }

            externallyLocked = restriction.blocked;

            // Preserve unsaved changes and allow autosave to resume
            if (!externallyLocked) {
              return;
            }
          }

          const discardConfirmed = await new Promise<boolean>((resolve) => {
            Alert.alert(
                t("applications.autosave.conflictTitle"),
                t("applications.autosave.conflictDescription"),
                [
                  {
                    text: t("common.cancel"),
                    style: "cancel",
                    onPress: () => resolve(false),
                  },
                  {
                    text: t("applications.autosave.discardAndRefresh"),
                    style: "destructive",
                    onPress: () => resolve(true),
                  },
                ],
                { cancelable: false }
            );
          });

          if (!discardConfirmed) {
            return;
          }
        } else {
          const saved = await flushApplicationAutosave();

          if (!saved) {
            await refreshSubmissionState(application.id);

            Alert.alert(
                t("applications.jkm.messages.attentionRequired"),
                t("applications.autosave.saveFailed")
            );

            return;
          }
        }
      }
    } finally {
      operationRef.current = false;
      setSaving(false);
    }

    await loadApplication();
  };

  // Retry failed application autosave operations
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
      setSaving(true);

      const saved = await flushApplicationAutosave();

      if (!saved) {
        await refreshSubmissionState(application.id);
      }
    } finally {
      operationRef.current = false;
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    const latestApplicationData = latestApplicationDataRef.current;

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
          await getJkmExternalSubmissionState(
              application.id
          );

      setExternalSubmissionState(submissionState);
      setSubmissionStateVerified(true);

      // Prevent recovery from overwriting unsaved application changes
      if (
          isExistingSubmission(submissionState) &&
          applicationHasUnsavedChanges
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
            !latestApplicationData ||
            !applicationReady ||
            !documentsLoaded ||
            !declarationAccepted ||
            alreadySubmitted ||
            requiresRecovery
        ) {
          throw new Error(
              "applications.jkm.messages.incompleteApplication"
          );
        }

        // Ensure all program-specific changes are persisted
        const programDataSaved =
            await flushProgramDataAutosave();

        if (!programDataSaved) {
          throw new Error(
              "applications.jkm.messages.draftSaveError"
          );
        }

        // Save supporting documents before submission
        await saveApplicationSupportingDocuments(application.id);

        let eligibilityAnswers: ProgramEligibilityAnswers = {};

        // Use the latest BAT application declarations
        if (latestApplicationData.programCode === "BAT") {
          const savedAnswers = await getSavedEligibilityAnswers("BAT");
          const batData = latestApplicationData.programSpecificData;
          const recommendationAvailable = batData.recommendation.recommendationAvailable;
          const recommendingAuthority = batData.recommendation.recommendingAuthority;

          const hasMedicalOrJkmRecommendation =
              recommendationAvailable === false
                  ? false
                  : recommendationAvailable === true
                      ? (
                          recommendingAuthority === "medical_officer" ||
                          recommendingAuthority === "jkm_officer"
                      )
                      : null;

          eligibilityAnswers = {
            bat: {
              ...savedAnswers,

              requestedAssistiveEquipment: true,

              estimatedEquipmentCost:
                  batData.equipment.estimatedCost ?? null,

              hasMedicalOrJkmRecommendation,
            },
          };
        }

        // Use the latest BPT application declarations
        if (latestApplicationData.programCode === "BPT") {
          const bptData = latestApplicationData.programSpecificData;

          const patient = bptData.patient;
          const caregiver = bptData.caregiver;
          const medicalConfirmation = bptData.medicalConfirmation;

          const isCaregiverApplication = bptData.applicationPathway === "caregiver";

          const isPatientApplication =
              bptData.applicationPathway === "non_bedridden_patient" ||
              bptData.applicationPathway ===
              "bedridden_patient_without_eligible_caregiver";

          const medicalConfirmationDate = medicalConfirmation.medicalConfirmationDate?.trim() ?? "";

          // Determine the medical confirmation validity period
          const assessmentDate = new Date();
          const medicalConfirmationCutoffYear = assessmentDate.getFullYear() - 2;
          const medicalConfirmationCutoffMonth = assessmentDate.getMonth();

          const medicalConfirmationCutoffDay =
              Math.min(
                  assessmentDate.getDate(),
                  new Date(
                      medicalConfirmationCutoffYear,
                      medicalConfirmationCutoffMonth + 1,
                      0
                  ).getDate()
              );

          const medicalConfirmationCutoff = [
            medicalConfirmationCutoffYear,
            String(medicalConfirmationCutoffMonth + 1)
                .padStart(2, "0"),
            String(medicalConfirmationCutoffDay)
                .padStart(2, "0"),
          ].join("-");

          const medicalConfirmationOutdated =
              medicalConfirmation.medicalConfirmationAvailable === true &&
              isValidBptDate(medicalConfirmationDate) &&
              medicalConfirmationDate < medicalConfirmationCutoff;

          const medicalConfirmationRequiresReview =
              medicalConfirmation.medicalConfirmationAvailable !== true ||
              !isValidBptDate(medicalConfirmationDate) ||
              medicalConfirmationOutdated;

          const multiplePatientsRequireReview =
              isCaregiverApplication &&
              typeof caregiver?.eligiblePersonsCaredFor === "number" &&
              caregiver.eligiblePersonsCaredFor > 1;

          const nonMalaysianCaregiverRequiresReview =
              bptData.applicationPathway ===
              "bedridden_patient_without_eligible_caregiver" &&
              bptData.reasonForSelfApplication ===
              "non_malaysian_caregiver";

          const medicalOrCaregiverReviewRequired =
              medicalConfirmationRequiresReview ||
              multiplePatientsRequireReview ||
              nonMalaysianCaregiverRequiresReview;

          eligibilityAnswers = {
            bpt: {
              assessmentSource: "application",

              applicantRole:
                  isCaregiverApplication
                      ? "caregiver"
                      : isPatientApplication
                          ? "patient"
                          : null,

              patient: {
                citizenship: patient.citizenship ?? null,
                residenceCountry: patient.residenceCountry ?? null,
                isOku: patient.isOku ?? null,
                hasChronicIllness: patient.hasChronicIllness ?? null,
                isBedridden: patient.isBedridden ?? null,
                requiresContinuousTreatment: patient.requiresContinuousTreatment ?? null,

                treatmentStartDate:
                    patient.requiresContinuousTreatment === true
                        ? patient.treatmentStartDate ?? null
                        : null,

                hasCaregiver:
                    isCaregiverApplication
                        ? true
                        : patient.hasCaregiver ?? null,
              },

              caregiverCitizenship:
                  patient.hasCaregiver === false
                      ? null
                      : caregiver?.citizenship ?? null,

              caregiverProvidesIntensiveCare:
                  patient.hasCaregiver === false
                      ? null
                      : caregiver?.providesIntensiveCare ?? null,

              medicalOrCaregiverReviewRequired,
            },
          };
        }

        // Use the latest BWE application declarations
        if (latestApplicationData.programCode === "BWE") {
          const bweData = latestApplicationData.programSpecificData;

          const hasChildren = bweData.hasChildren ?? null;
          const hasNoChildren = hasChildren === false;

          // Family and caregiver support declarations
          const livesWithFamilyOrCaregiver =
              hasNoChildren
                  ? bweData.livesWithFamilyOrCaregiver ?? null
                  : null;

          const dependsOnFamilyOrCaregiver =
              hasNoChildren
                  ? bweData.dependsOnFamilyOrCaregiver ?? null
                  : null;

          const hasFamilyOrCaregiverSupport =
              livesWithFamilyOrCaregiver === true ||
              dependsOnFamilyOrCaregiver === true;

          const requiresSupportingHouseholdInformation =
              hasNoChildren &&
              hasFamilyOrCaregiverSupport;

          // Supporting household financial declarations
          const familyOrCaregiverMonthlyIncome =
              requiresSupportingHouseholdInformation
                  ? bweData.familyOrCaregiverMonthlyIncome ?? null
                  : null;

          const familyOrCaregiverHouseholdSize =
              requiresSupportingHouseholdInformation
                  ? bweData.familyOrCaregiverHouseholdSize ?? null
                  : null;

          // Institutional residence declarations
          const isInInstitution = bweData.isInInstitution ?? null;

          const institutionType =
              isInInstitution === true
                  ? bweData.institutionType ?? null
                  : null;

          const isCareCentre = institutionType === "day_care_centre" || institutionType === "residential_care_centre";
          const requiresCareCentreInformation = isInInstitution === true && isCareCentre;

          const careCentreReceivesRationGrant =
              requiresCareCentreInformation
                  ? bweData.careCentreReceivesRationGrant ?? null
                  : null;

          const careCentreProvidesFreeServices =
              requiresCareCentreInformation
                  ? bweData.careCentreProvidesFreeServices ?? null
                  : null;

          eligibilityAnswers = {
            bwe: {
              assessmentSource: "application",

              hasChildren,

              livesWithFamilyOrCaregiver,
              dependsOnFamilyOrCaregiver,

              familyOrCaregiverMonthlyIncome,
              familyOrCaregiverHouseholdSize,

              isInInstitution,
              institutionType,
              careCentreReceivesRationGrant,
              careCentreProvidesFreeServices,
            },
          };
        }

        const assessment =
            await assessApplicantEligibility(
                programCode,
                {
                  answers: eligibilityAnswers,
                }
            );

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
                  t("applications.jkm.messages.confirmDescription"),
                ].join("\n\n")
                : t("applications.jkm.messages.confirmDescription");

        const submissionConfirmed =
            await confirmApplicationSubmission({
              title: requiresEligibilityNotice
                  ? t("applications.eligibility.submissionConfirmation.title")
                  : t("applications.jkm.messages.confirmTitle"),

              description: confirmationDescription,

              cancelLabel: t("common.cancel"),

              confirmLabel: requiresEligibilityNotice
                  ? t("applications.eligibility.submissionConfirmation.proceed")
                  : t("applications.jkm.buttons.confirm"),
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
          await submitJkmApplication(
              application.id,
              programCode
          );

      applyConfirmation(result, application);

      // Reload the saved documents after submission
      await loadApplicationSupportingDocuments(
          application.id,
          application.profileId
      );

      Alert.alert(
          result.alreadySubmitted
              ? t("applications.jkm.messages.alreadySubmittedTitle")
              : t("applications.jkm.messages.successTitle"),

          t("applications.jkm.messages.successDescription", {
            referenceNo: result.referenceNo
          })
      );
    } catch (err) {
      const message =
          err instanceof Error
              ? err.message
              : "applications.jkm.messages.submissionError";

      setError(message);

      await refreshSubmissionState(application.id);

      Alert.alert(
          t("applications.jkm.messages.attentionRequired"),
          t(message, { defaultValue: message })
      );
    } finally {
      operationRef.current = false;
      setSubmitting(false);
    }
  };

  return (
      <ApplicationScreenLayout
          provider="jkm"
          programCode={programCode}
          loading={loading}
          error={error}
          onRefresh={handleApplicationRefresh}
          refreshDisabled={busy || documentsBusy || leaving}
          autosaveIndicator={
              application &&
              (!applicationLocked || applicationHasUnsavedChanges) && (
                  <ApplicationAutosaveIndicator
                      status={applicationAutosaveStatus}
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
                      provider="jkm"
                      mode={mode}
                      canSubmit={canSubmit}
                      submitting={submitting}
                      refreshing={loading}
                      saving={saving || documentsBusy || leaving}
                      onSubmit={handleSubmit}
                  />
              )
          }
      >
        <ApplicationSummaryCard
            provider="jkm"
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
            provider="jkm"
            confirmation={confirmation}
            alreadySubmitted={alreadySubmitted}
            expanded={showConfirmationDetails}
            onExpandedChange={setShowConfirmationDetails}
        />

        {(alreadySubmitted || requiresRecovery) && (
            <Text className="text-xs text-muted-foreground">
              {t("applications.jkm.messages.applicationLocked")}
            </Text>
        )}

        {externalSubmissionState === "pending" && (
            <ApplicationAlert
                variant="warning"
                title={t("applications.jkm.messages.pendingTitle")}
            >
              {t("applications.jkm.messages.pendingDescription")}
            </ApplicationAlert>
        )}

        {externalSubmissionState === "unknown" && (
            <ApplicationAlert
                variant="warning"
                title={t("applications.jkm.messages.unknownTitle")}
            >
              {t("applications.jkm.messages.unknownDescription")}
            </ApplicationAlert>
        )}

        {externalSubmissionState === "failed" && (
            <ApplicationAlert
                variant="error"
                title={t("applications.jkm.messages.failedTitle")}
            >
              {t("applications.jkm.messages.failedDescription")}
            </ApplicationAlert>
        )}

        {!alreadySubmitted && (
            <ApplicationReadinessSection
                provider="jkm"
                applicant={applicant}
                programSpecificDataComplete={programSpecificDataComplete}
                applicationLocked={applicationLocked}
                expanded={showReadiness}
                onExpandedChange={setShowReadiness}
            />
        )}

        <ApplicantInformationSection
            provider="jkm"
            applicant={applicant}
            expanded={showApplicantDetails}
            onExpandedChange={setShowApplicantDetails}
        />

        {applicationData && (
            <View className="gap-2">
              <JkmProgramSpecificSection
                  data={applicationData}
                  complete={programSpecificDataComplete}
                  onChange={handleProgramSpecificDataChange}
                  disabled={!canEdit || documentsBusy || leaving}
                  expanded={showProgramSpecificData}
                  onExpandedChange={setShowProgramSpecificData}
              />
            </View>
        )}

        {application && (
            <SupportingDocumentsSection
                documents={documents}
                selectedDocumentIds={selectedDocumentIds}
                savedDocumentIds={savedDocumentIds}
                applicationLocked={
                    alreadySubmitted || requiresRecovery
                }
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
                provider="jkm"
                assessment={preliminaryEligibility}
                alreadySubmitted={alreadySubmitted}
                requiresRecovery={requiresRecovery}
                expanded={showPreliminaryEligibility}
                onExpandedChange={setShowPreliminaryEligibility}
            />
        )}

        {application && !applicationLocked && (
            <View className="gap-2">
              <Text className="text-sm text-muted-foreground">
                {t("applications.jkm.messages.reviewDescription")}
              </Text>

              <ApplicationDeclaration
                  title={t("applications.jkm.sections.applicationReview")}
                  description={t("applications.jkm.messages.declaration")}
                  accepted={declarationAccepted}
                  onChange={handleDeclarationChange}
                  disabled={
                      !canEdit ||
                      !documentsLoaded ||
                      documentsBusy ||
                      leaving
                  }
              />
            </View>
        )}
      </ApplicationScreenLayout>
  );
}
