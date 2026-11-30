import { supabase } from "../../../lib/supabase";
import { getCurrentProfileId } from "../../profile/profileService";

import {
  EDITABLE_APPLICATION_STATUSES,
} from "../../../constants/applications/applications";

import type {
  ApplicationStatus,
  JkmProgramCode,
  JkmApplicationDraftData,
  BptApplicationPathway,
  BptSelfApplicationReason,
  BptCaregiverDeclaration
} from "../../../types/applications";

import { getSavedEligibilityAnswers } from "../../eligibility/eligibilityQuestionnaireService";

import { getApplicantEligibilityData } from "../../eligibility/eligibilityDataService";
import { buildEligibilityFacts } from "../../../utils/eligibility/eligibilityFacts";

type ApplicationData = Record<string, unknown>;

interface ApplicationOwnershipRow {
  id: string;
  profile_id: string;
  status: ApplicationStatus;
  aid_programs: {
    code: string;
  } | null;
}

// Validate an object
function isRecord(
    value: unknown,
): value is Record<string, unknown> {
  return (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
  );
}

// Validate supported JKM programmes
function isJkmProgramCode(
    value: unknown,
): value is JkmProgramCode {
  return (
      value === "BA" ||
      value === "BAT" ||
      value === "BPT" ||
      value === "BWE"
  );
}

// Validate the structure of a JKM application draft
function hasValidJkmApplicationDraftStructure(
    value: unknown,
): boolean {
  if (!isRecord(value)) {
    return false;
  }

  if (
      value.schemaVersion !== 1 ||
      !isJkmProgramCode(value.programCode) ||
      !isRecord(value.programSpecificData)
  ) {
    return false;
  }

  const programSpecificData = value.programSpecificData;

  switch (value.programCode) {
    case "BA":
      return (
          programSpecificData.additionalCircumstances === undefined ||
          programSpecificData.additionalCircumstances === null ||
          isRecord(programSpecificData.additionalCircumstances)
      );

    case "BAT":
      return (
          isRecord(programSpecificData.beneficiary) &&
          isRecord(programSpecificData.equipment) &&
          isRecord(programSpecificData.recommendation)
      );

    case "BPT":
      return (
          isRecord(programSpecificData.patient) &&
          isRecord(programSpecificData.medicalConfirmation) &&
          (
              programSpecificData.caregiver === undefined ||
              programSpecificData.caregiver === null ||
              isRecord(programSpecificData.caregiver)
          )
      );

    case "BWE": {
      const booleanFields = [
        "hasChildren",
        "livesWithFamilyOrCaregiver",
        "dependsOnFamilyOrCaregiver",
        "isInInstitution",
        "careCentreReceivesRationGrant",
        "careCentreProvidesFreeServices",
      ];

      const hasValidBooleanFields = booleanFields.every((field) => {
        const value = programSpecificData[field];

        return (
            value === undefined ||
            value === null ||
            typeof value === "boolean"
        );
      });

      const institutionType = programSpecificData.institutionType;

      const hasValidInstitutionType =
          institutionType === undefined ||
          institutionType === null ||
          institutionType === "jkm_institution" ||
          institutionType === "day_care_centre" ||
          institutionType === "residential_care_centre" ||
          institutionType === "other";

      const monthlyIncome = programSpecificData.familyOrCaregiverMonthlyIncome;

      const hasValidMonthlyIncome =
          monthlyIncome === undefined ||
          monthlyIncome === null ||
          (
              typeof monthlyIncome === "number" &&
              Number.isFinite(monthlyIncome) &&
              monthlyIncome >= 0
          );

      const householdSize = programSpecificData.familyOrCaregiverHouseholdSize;

      const hasValidHouseholdSize =
          householdSize === undefined ||
          householdSize === null ||
          (
              typeof householdSize === "number" &&
              Number.isSafeInteger(householdSize) &&
              householdSize >= 1
          );

      const textFields = [
        "incomeDeclarationDetails",
        "specialConsiderationReason",
      ];

      const hasValidTextFields = textFields.every((field) => {
        const value = programSpecificData[field];

        return (
            value === undefined ||
            value === null ||
            typeof value === "string"
        );
      });

      const hasValidSpecialConsideration =
          programSpecificData.specialConsiderationRequested === null ||
          typeof programSpecificData.specialConsiderationRequested === "boolean";

      return (
          hasValidBooleanFields &&
          hasValidInstitutionType &&
          hasValidMonthlyIncome &&
          hasValidHouseholdSize &&
          hasValidTextFields &&
          hasValidSpecialConsideration
      );
    }

    default:
      return false;
  }
}

// Retrieve an application belonging to the current applicant
async function getOwnedApplication(
    applicationId: string,
): Promise<ApplicationOwnershipRow> {
  const profileId = await getCurrentProfileId();

  const { data, error } = await supabase
      .from("applications")
      .select(`
        id,
        profile_id,
        status,
        aid_programs(code)
      `)
      .eq("id", applicationId)
      .eq("profile_id", profileId)
      .maybeSingle();

  if (error) {
    throw new Error(
        `Unable to retrieve application: ${error.message}`,
    );
  }

  if (!data) {
    throw new Error(
        "Application not found or access denied.",
    );
  }

  return data as unknown as ApplicationOwnershipRow;
}

// Retrieve and validate the application's JKM programme
function getApplicationProgramCode(
    application: ApplicationOwnershipRow,
): JkmProgramCode {
  const programCode = application.aid_programs?.code
      ?.trim()
      .toUpperCase();

  if (!isJkmProgramCode(programCode)) {
    throw new Error(
        "The application does not belong to a supported JKM program.",
    );
  }

  return programCode;
}

// Verify that the declaration belongs to the application
function validateApplicationProgram(
    application: ApplicationOwnershipRow,
    programCode: JkmProgramCode,
): void {
  const applicationProgramCode =
      getApplicationProgramCode(application);

  if (applicationProgramCode !== programCode) {
    throw new Error(
        "The application data does not belong to this aid program.",
    );
  }
}

// Verify that the application remains editable
function validateApplicationEditable(
    application: ApplicationOwnershipRow,
): void {
  if (!EDITABLE_APPLICATION_STATUSES.includes(application.status)) {
    throw new Error(
        "JKM application data cannot be modified for this application.",
    );
  }
}

// Construct the initial programme-specific application draft
export function buildInitialJkmApplicationData(
    programCode: JkmProgramCode,
): JkmApplicationDraftData {
  switch (programCode) {

    // Bantuan Am Persekutuan
    case "BA":
      return {
        schemaVersion: 1,
        programCode: "BA",
        programSpecificData: {
          receivesOtherJkmMonthlyAssistance: null,
          currentJkmAssistanceProgram: null,

          additionalCircumstances: {
            economicHardship: null,
            healthRelatedNeeds: null,
            dependentRelatedNeeds: null,
            otherCircumstances: null,
            description: null,
          },
        },
      };

    // Bantuan Alat Tiruan / Alat Sokongan
    case "BAT":
      return {
        schemaVersion: 1,
        programCode: "BAT",
        programSpecificData: {
          beneficiary: {
            type: null,
            fullName: null,
            identificationNo: null,
            relationshipToApplicant: null,
            health: null,
          },

          functionalLimitationDescription: null,

          equipment: {
            equipmentType: null,
            equipmentDescription: null,
            purpose: null,
            estimatedCost: null,
            supplierName: null,
            quotationAvailable: null,
          },

          recommendation: {
            recommendationAvailable: null,
            recommendingAuthority: null,
            recommendationOfficerName: null,
            recommendationInstitution: null,
            recommendationDetails: null,
          },

          additionalJustification: null,
        },
      };

    // Bantuan Penjagaan OKU / Pesakit Kronik
    case "BPT":
      return {
        schemaVersion: 1,
        programCode: "BPT",
        programSpecificData: {
          applicationPathway: null,

          patient: {
            fullName: null,
            identificationNo: null,
            citizenship: null,
            residenceCountry: null,
            relationshipToApplicant: null,

            isOku: null,
            okuRegistered: null,
            hasChronicIllness: null,
            chronicIllnessDetails: null,
            isBedridden: null,
            requiresContinuousTreatment: null,
            treatmentStartDate: null,
            hasCaregiver: null,
          },

          caregiver: null,

          medicalConfirmation: {
            medicalConfirmationAvailable: null,
            medicalConfirmationDate: null,
            medicalInstitution: null,
            medicalOfficerName: null,
            diagnosisDetails: null,
            treatmentDetails: null,
            specialistDetails: null,
          },

          reasonForSelfApplication: null,
          additionalRemarks: null,
        },
      };

    // Bantuan Warga Emas
    case "BWE":
      return {
        schemaVersion: 1,
        programCode: "BWE",
        programSpecificData: {
          hasChildren: null,

          livesWithFamilyOrCaregiver: null,
          dependsOnFamilyOrCaregiver: null,

          familyOrCaregiverMonthlyIncome: null,
          familyOrCaregiverHouseholdSize: null,

          isInInstitution: null,
          institutionType: null,
          careCentreReceivesRationGrant: null,
          careCentreProvidesFreeServices: null,

          incomeDeclarationDetails: null,

          specialConsiderationRequested: null,
          specialConsiderationReason: null,
        },
      };

    default:
      throw new Error(
          "Unsupported JKM application program.",
      );
  }
}

// Initialize application data using available questionnaire answers
export async function buildPrefilledJkmApplicationData(
    programCode: JkmProgramCode
): Promise<JkmApplicationDraftData> {
  const applicationData = buildInitialJkmApplicationData(programCode);

  // 1 - BAT questionnaire prefilling
  if (applicationData.programCode === "BAT") {
    try {
      const answers = await getSavedEligibilityAnswers("BAT");

      if (!answers) {
        return applicationData;
      }

      const estimatedCost = answers.estimatedEquipmentCost;

      const hasValidEstimatedCost =
          answers.requestedAssistiveEquipment === true &&
          typeof estimatedCost === "number" &&
          Number.isFinite(estimatedCost) &&
          estimatedCost >= 0;

      return {
        ...applicationData,
        programSpecificData: {
          ...applicationData.programSpecificData,

          equipment: {
            ...applicationData.programSpecificData.equipment,

            estimatedCost: hasValidEstimatedCost ? estimatedCost : null,
          },

          recommendation: {
            ...applicationData.programSpecificData.recommendation,

            recommendationAvailable: answers.hasMedicalOrJkmRecommendation === true ? true : null,
          },
        },
      };
    } catch (error) {
      console.warn(
          "[JKM Application] Unable to prefill BAT questionnaire answer:",
          error
      );
    }
  }

  // 2 - BPT questionnaire and profile prefilling
  if (applicationData.programCode === "BPT") {
    try {
      const applicantData = await getApplicantEligibilityData();

      const answers = applicantData.bpt;

      if (!answers) {
        return applicationData;
      }

      const facts = buildEligibilityFacts(applicantData);
      const isPatient = facts.applicantIsPatient === true;
      const isCaregiver = facts.applicantIsCaregiver === true;

      let applicationPathway: BptApplicationPathway | null = null;

      let reasonForSelfApplication: BptSelfApplicationReason | null = null;

      // Identify the caregiver application pathway
      if (isCaregiver) {
        applicationPathway = "caregiver";
      }

      // Identify the non-bedridden patient application pathway
      else if (
          isPatient &&
          facts.patientIsBedridden === false
      ) {
        applicationPathway = "non_bedridden_patient";
      }

      // Identify the bedridden patient self-application pathway
      else if (
          isPatient &&
          facts.patientIsBedridden === true
      ) {
        if (facts.hasCaregiver === false) {
          applicationPathway =
              "bedridden_patient_without_eligible_caregiver";

          reasonForSelfApplication = "no_caregiver";
        }

        else if (
            facts.hasCaregiver === true &&
            facts.caregiverCitizenship === "Non-Malaysian"
        ) {
          applicationPathway =
              "bedridden_patient_without_eligible_caregiver";

          reasonForSelfApplication = "non_malaysian_caregiver";
        }
      }

      // Avoid assigning an unsupported or uncertain application pathway
      if (!applicationPathway) {
        return applicationData;
      }

      const patientCitizenship =
          facts.patientCitizenship === "Malaysian" ||
          facts.patientCitizenship === "Non-Malaysian"
              ? facts.patientCitizenship
              : null;

      const patientResidenceCountry =
          facts.patientResidenceCountry === "Malaysia"
              ? "Malaysia"
              : facts.patientResidenceCountry
                  ? "Other"
                  : null;

      const caregiverCitizenship =
          facts.caregiverCitizenship === "Malaysian" ||
          facts.caregiverCitizenship === "Non-Malaysian"
              ? facts.caregiverCitizenship
              : null;

      // Preserve the same treatment date precedence as eligibility assessment
      const treatmentStartDate =
          facts.patientRequiresContinuousTreatment === true
              ? isPatient
                  ? applicantData.healthProfile?.treatment_start_date ??
                  answers.patient?.treatmentStartDate ??
                  null
                  : answers.patient?.treatmentStartDate ?? null
              : null;

      // OKU registration belongs to the applicant's health profile
      const okuRegistered =
          isPatient &&
          facts.patientIsOku === true
              ? applicantData.healthProfile?.oku_registered ?? null
              : null;

      const hasCaregiver =
          isCaregiver
              ? true
              : facts.hasCaregiver ?? null;

      let caregiver: BptCaregiverDeclaration | null = null;

      // The applicant is the caregiver
      if (isCaregiver) {
        caregiver = {
          fullName: null,
          identificationNo: null,
          citizenship: caregiverCitizenship,
          relationship: null,

          providesIntensiveCare:
              facts.caregiverProvidesIntensiveCare ?? null,

          eligiblePersonsCaredFor: null,
        };
      }

      // The patient has another caregiver
      else if (hasCaregiver === true) {
        caregiver = {
          fullName: null,
          identificationNo: null,
          citizenship: caregiverCitizenship,
          relationship: null,

          providesIntensiveCare:
              facts.caregiverProvidesIntensiveCare ?? null,

          eligiblePersonsCaredFor: null,
        };
      }

      return {
        ...applicationData,

        programSpecificData: {
          ...applicationData.programSpecificData,
          applicationPathway,

          patient: {
            ...applicationData.programSpecificData.patient,
            citizenship: patientCitizenship,
            residenceCountry: patientResidenceCountry,
            relationshipToApplicant: isPatient ? "self" : null,
            isOku: facts.patientIsOku ?? null,
            okuRegistered,
            hasChronicIllness: facts.patientHasChronicIllness ?? null,
            isBedridden: facts.patientIsBedridden ?? null,
            requiresContinuousTreatment: facts.patientRequiresContinuousTreatment ?? null,
            treatmentStartDate,
            hasCaregiver,
          },

          caregiver,
          reasonForSelfApplication,
        },
      };
    } catch (error) {
      console.warn(
          "[JKM Application] Unable to prefill BPT application data:",
          error
      );
    }
  }

  // 3 - BWE questionnaire and profile prefilling
  if (applicationData.programCode === "BWE") {
    try {
      const applicantData = await getApplicantEligibilityData();

      const answers = applicantData.bwe;
      const facts = buildEligibilityFacts(applicantData);

      const hasChildren = facts.hasChildren ?? null;
      const hasNoChildren = hasChildren === false;

      const livesWithFamilyOrCaregiver =
          hasNoChildren
              ? facts.livesWithFamilyOrCaregiver ?? null
              : null;

      const dependsOnFamilyOrCaregiver =
          hasNoChildren
              ? facts.dependsOnFamilyOrCaregiver ?? null
              : null;

      const hasFamilyOrCaregiverSupport =
          livesWithFamilyOrCaregiver === true ||
          dependsOnFamilyOrCaregiver === true;

      const requiresSupportingHouseholdInformation =
          hasNoChildren && hasFamilyOrCaregiverSupport;

      // Validate supporting household monthly income
      const monthlyIncome =
          answers?.familyOrCaregiverMonthlyIncome;

      const hasValidMonthlyIncome =
          typeof monthlyIncome === "number" &&
          Number.isFinite(monthlyIncome) &&
          monthlyIncome >= 0;

      // Validate supporting household size
      const householdSize =
          answers?.familyOrCaregiverHouseholdSize;

      const hasValidHouseholdSize =
          typeof householdSize === "number" &&
          Number.isSafeInteger(householdSize) &&
          householdSize >= 1;

      const familyOrCaregiverMonthlyIncome =
          requiresSupportingHouseholdInformation &&
          hasValidMonthlyIncome
              ? monthlyIncome
              : null;

      const familyOrCaregiverHouseholdSize =
          requiresSupportingHouseholdInformation &&
          hasValidHouseholdSize
              ? householdSize
              : null;

      // Retrieve reconciled institutional residence information
      const isInInstitution = facts.isInInstitution ?? null;
      const recordedInstitutionType = facts.institutionType;

      const institutionType =
          isInInstitution === true &&
          (
              recordedInstitutionType === "jkm_institution" ||
              recordedInstitutionType === "day_care_centre" ||
              recordedInstitutionType === "residential_care_centre" ||
              recordedInstitutionType === "other"
          )
              ? recordedInstitutionType
              : null;

      const isCareCentre =
          institutionType === "day_care_centre" ||
          institutionType === "residential_care_centre";

      const requiresCareCentreInformation = isInInstitution === true && isCareCentre;

      const careCentreReceivesRationGrant =
          requiresCareCentreInformation
              ? facts.careCentreReceivesRationGrant ?? null
              : null;

      const careCentreProvidesFreeServices =
          requiresCareCentreInformation
              ? facts.careCentreProvidesFreeServices ?? null
              : null;

      return {
        ...applicationData,

        programSpecificData: {
          ...applicationData.programSpecificData,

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
    } catch (error) {
      console.warn(
          "[JKM Application] Unable to prefill BWE application data:",
          error
      );
    }
  }

  return applicationData;
}

// Persist programme-specific JKM application declarations
export async function saveJkmApplicationData(
    applicationId: string,
    applicationData: JkmApplicationDraftData,
): Promise<JkmApplicationDraftData> {
  // Validate the application draft structure
  if (!hasValidJkmApplicationDraftStructure(applicationData)) {
    throw new Error(
        "Invalid JKM application data.",
    );
  }

  // Verify application ownership
  const application = await getOwnedApplication(applicationId);

  // Verify programme consistency and editability
  validateApplicationProgram(
      application,
      applicationData.programCode,
  );

  validateApplicationEditable(application);

  // Perform the protected JSONB merge
  const { error } = await supabase.rpc(
      "save_jkm_application_data",
      {
        p_application_id: applicationId,
        p_jkm_application: applicationData,
      },
  );

  if (error) {
    throw new Error(
        `Unable to save JKM application data: ${error.message}`,
    );
  }

  return applicationData;
}

// Retrieve previously saved JKM application declarations
export async function getJkmApplicationData(
    applicationId: string,
): Promise<JkmApplicationDraftData | null> {
  // Verify application ownership
  const application = await getOwnedApplication(applicationId);

  // Verify supported JKM programme
  const programCode = getApplicationProgramCode(application);

  const { data, error } = await supabase
      .from("application_data")
      .select("data")
      .eq("application_id", applicationId)
      .maybeSingle();

  if (error) {
    throw new Error(
        `Unable to retrieve JKM application data: ${error.message}`,
    );
  }

  // The application may not contain declarations yet
  if (!data) {
    return null;
  }

  if (!isRecord(data.data)) {
    throw new Error(
        "Invalid stored application data.",
    );
  }

  const applicationData: ApplicationData = data.data;

  const jkmApplication = applicationData.jkmApplication;

  if (
      jkmApplication === null ||
      jkmApplication === undefined
  ) {
    return null;
  }

  if (!hasValidJkmApplicationDraftStructure(jkmApplication)) {
    throw new Error(
        "Invalid stored JKM application data.",
    );
  }

  // The draft structure has been checked.
  // Full field validation is performed before submission.
  const draft = jkmApplication as JkmApplicationDraftData;

  if (draft.programCode !== programCode) {
    throw new Error(
        "Stored JKM application program mismatch.",
    );
  }

  return draft;
}
