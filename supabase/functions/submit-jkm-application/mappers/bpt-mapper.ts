import { HttpError } from "../../_shared/response.ts";

import {
  mapCommonApplicationData,
  mapHealth,
  mapRequiredText,
  mapNullableText,
  mapNullableBoolean,
  mapNullableDate,
  mapNullableCitizenship,
  mapNullableInteger,
  type JkmCommonMapperInput, JkmSourceRecord,
} from "./common-mapper.ts";

import type {
  JkmApplicantData,
  JkmHealthData,
  BptApplicationPathway,
  BptSelfApplicationReason,
  BptPatientResidenceCountry,
  BptPatientData,
  BptCaregiverData,
  BptMedicalConfirmationData,
  BptProgramSpecificData,
  BptApplicationData,
} from "../jkm-types.ts";

// BPT-specific mapper input
export interface BptPatientMapperInput {
  fullName?: unknown;
  identificationNo?: unknown;
  citizenship?: unknown;
  residenceCountry?: unknown;
  relationshipToApplicant?: unknown;

  isOku?: unknown;
  okuRegistered?: unknown;
  hasChronicIllness?: unknown;
  chronicIllnessDetails?: unknown;
  isBedridden?: unknown;
  requiresContinuousTreatment?: unknown;
  treatmentStartDate?: unknown;

  hasCaregiver?: unknown;
}

export interface BptCaregiverMapperInput {
  fullName?: unknown;
  identificationNo?: unknown;
  citizenship?: unknown;
  relationship?: unknown;
  providesIntensiveCare?: unknown;
  eligiblePersonsCaredFor?: unknown;
}

export interface BptMedicalConfirmationMapperInput {
  medicalConfirmationAvailable?: unknown;
  medicalConfirmationDate?: unknown;
  medicalInstitution?: unknown;
  medicalOfficerName?: unknown;
  diagnosisDetails?: unknown;
  treatmentDetails?: unknown;
  specialistDetails?: unknown;
}

export interface BptSpecificMapperInput {
  applicationPathway: unknown;

  patient: BptPatientMapperInput;

  caregiver?: BptCaregiverMapperInput | null;

  medicalConfirmation: BptMedicalConfirmationMapperInput;

  reasonForSelfApplication?: unknown;
  additionalRemarks?: unknown;
}

export interface BptMapperInput
    extends JkmCommonMapperInput {
  bptSpecificData: BptSpecificMapperInput;
}

const BPT_RELATIONSHIPS = [
  "spouse",
  "child",
  "parent",
  "sibling",
  "grandchild",
  "grandparent",
  "other",
] as const;

// Validate required boolean declarations
function mapRequiredBptBoolean(
    value: unknown,
    fieldName: string
): boolean {
  const result = mapNullableBoolean(
      value,
      fieldName
  );

  if (result === null) {
    throw new HttpError(
        422,
        `${fieldName} is required`
    );
  }

  return result;
}

// Validate BPT identification numbers
function mapBptIdentificationNo(
    value: unknown,
    citizenship: string | null,
    fieldName: string
): string | null {
  const text = mapNullableText(
      value,
      fieldName,
      50
  );

  if (text === null) {
    return null;
  }

  const normalized = text
      .replace(/[\s-]/g, "")
      .toUpperCase();

  if (citizenship === "Malaysian") {
    if (!/^\d{12}$/.test(normalized)) {
      throw new HttpError(
          422,
          `Invalid ${fieldName}`
      );
    }

    return normalized;
  }

  if (!/^[A-Z0-9]{1,30}$/.test(normalized)) {
    throw new HttpError(
        422,
        `Invalid ${fieldName}`
    );
  }

  return normalized;
}

// Validate BPT declaration dates
function mapBptDate(
    value: unknown,
    fieldName: string
): string | null {
  const date = mapNullableDate(
      value,
      fieldName
  );

  if (date === null) {
    return null;
  }

  const today = new Intl.DateTimeFormat(
      "en-CA",
      {
        timeZone: "Asia/Kuala_Lumpur",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }
  ).formatToParts(new Date());

  const year = today.find(
      (part) => part.type === "year"
  )?.value;

  const month = today.find(
      (part) => part.type === "month"
  )?.value;

  const day = today.find(
      (part) => part.type === "day"
  )?.value;

  const todayDate = `${year}-${month}-${day}`;

  if (
      date < "1900-01-01" ||
      date > todayDate
  ) {
    throw new HttpError(
        422,
        `Invalid ${fieldName}`
    );
  }

  return date;
}

// Validate BPT relationships
function mapBptRelationship(
    value: unknown,
    fieldName: string,
    required = false
): string | null {
  const relationship = mapNullableText(
      value,
      fieldName,
      50
  );

  if (relationship === null) {
    if (required) {
      throw new HttpError(
          422,
          `${fieldName} is required`
      );
    }

    return null;
  }

  if (
      !BPT_RELATIONSHIPS.some(
          (item) => item === relationship
      )
  ) {
    throw new HttpError(
        422,
        `Invalid ${fieldName}`
    );
  }

  return relationship;
}

// BPT application pathway
function mapBptApplicationPathway(
    value: unknown
): BptApplicationPathway {
  if (
      value === "caregiver" ||
      value === "non_bedridden_patient" ||
      value === "bedridden_patient_without_eligible_caregiver"
  ) {
    return value;
  }

  throw new HttpError(
      422,
      "Please select a valid BPT application pathway"
  );
}

// Patient residence country
function mapBptPatientResidenceCountry(
    value: unknown
): BptPatientResidenceCountry | null {
  const country = mapNullableText(
      value,
      "Patient residence country",
      50
  );

  if (country === null) {
    return null;
  }

  if (
      country === "Malaysia" ||
      country === "Other"
  ) {
    return country;
  }

  throw new HttpError(
      422,
      "Invalid patient residence country"
  );
}

// Reason for self-application
function mapBptSelfApplicationReason(
    value: unknown
): BptSelfApplicationReason | null {
  const reason = mapNullableText(
      value,
      "Reason for self-application",
      100
  );

  if (reason === null) {
    return null;
  }

  if (
      reason === "no_caregiver" ||
      reason === "non_malaysian_caregiver"
  ) {
    return reason;
  }

  throw new HttpError(
      422,
      "Invalid reason for self-application"
  );
}

// BPT patient information
export function mapBptPatient(
    input: BptPatientMapperInput,
    pathway: BptApplicationPathway,
    applicant: JkmApplicantData,
    applicantResidenceCountry: BptPatientResidenceCountry
): BptPatientData {
  const patientIsApplicant =
      pathway !== "caregiver";

  const declaredName = mapNullableText(
      input.fullName,
      "Patient full name",
      150
  );

  const declaredCitizenship =
      mapNullableCitizenship(
          input.citizenship,
          "Patient citizenship"
      );

  const declaredIdentificationNo =
      mapBptIdentificationNo(
          input.identificationNo,
          patientIsApplicant
              ? applicant.citizenship
              : declaredCitizenship,
          "Patient identification number"
      );

  const declaredResidenceCountry =
      mapBptPatientResidenceCountry(
          input.residenceCountry
      );

  const applicantIdentificationNo =
      mapBptIdentificationNo(
          applicant.identificationNo,
          applicant.citizenship,
          "Applicant identification number"
      );

  let fullName: string;
  let identificationNo: string | null;
  let citizenship: string | null;
  let residenceCountry: BptPatientResidenceCountry | null;
  let relationshipToApplicant: string | null;

  // Applicant is also the patient
  if (patientIsApplicant) {
    if (
        declaredName !== null &&
        declaredName !== applicant.fullName
    ) {
      throw new HttpError(
          422,
          "The patient name must match the applicant name"
      );
    }

    if (
        declaredIdentificationNo !== null &&
        declaredIdentificationNo !==
        applicantIdentificationNo
    ) {
      throw new HttpError(
          422,
          "The patient identification number must match the applicant identification number"
      );
    }

    if (
        declaredCitizenship !== null &&
        declaredCitizenship !== applicant.citizenship
    ) {
      throw new HttpError(
          422,
          "The patient citizenship must match the applicant citizenship"
      );
    }

    if (
        declaredResidenceCountry !== null &&
        declaredResidenceCountry !==
        applicantResidenceCountry
    ) {
      throw new HttpError(
          422,
          "The patient residence country must match the applicant residential address"
      );
    }

    const declaredRelationship = mapNullableText(
        input.relationshipToApplicant,
        "Patient relationship to applicant",
        50
    );

    if (
        declaredRelationship !== null &&
        declaredRelationship !== "self"
    ) {
      throw new HttpError(
          422,
          "Invalid relationship for a self-application"
      );
    }

    fullName = applicant.fullName;
    identificationNo = applicantIdentificationNo;
    citizenship = applicant.citizenship;
    residenceCountry = applicantResidenceCountry;
    relationshipToApplicant = null;
  } else {
    // Applicant is applying as a caregiver
    // Patient information must describe another individual
    fullName = mapRequiredText(
        input.fullName,
        "Patient full name",
        150
    );

    if (declaredIdentificationNo === null) {
      throw new HttpError(
          422,
          "Patient identification number is required"
      );
    }

    if (
        declaredIdentificationNo ===
        applicantIdentificationNo
    ) {
      throw new HttpError(
          422,
          "The patient must not have the same identification number as the caregiver applicant"
      );
    }

    if (declaredCitizenship === null) {
      throw new HttpError(
          422,
          "Patient citizenship is required"
      );
    }

    if (declaredResidenceCountry === null) {
      throw new HttpError(
          422,
          "Patient residence country is required"
      );
    }

    identificationNo = declaredIdentificationNo;
    citizenship = declaredCitizenship;
    residenceCountry = declaredResidenceCountry;

    relationshipToApplicant = mapBptRelationship(
        input.relationshipToApplicant,
        "Patient relationship to applicant",
        true
    );
  }

  // Use final application health declarations
  // Do not substitute previous profile or questionnaire values
  const isOku =
      pathway === "non_bedridden_patient"
          ? mapNullableBoolean(
              input.isOku,
              "Patient OKU status"
          )
          : mapRequiredBptBoolean(
              input.isOku,
              "Patient OKU status"
          );

  const okuRegistered =
      isOku === true
          ? mapRequiredBptBoolean(
              input.okuRegistered,
              "Patient OKU registration"
          )
          : null;

  const hasChronicIllness =
      mapRequiredBptBoolean(
          input.hasChronicIllness,
          "Patient chronic illness status"
      );

  const isBedridden =
      mapRequiredBptBoolean(
          input.isBedridden,
          "Patient bedridden status"
      );

  const requiresContinuousTreatment =
      pathway === "non_bedridden_patient"
          ? mapRequiredBptBoolean(
              input.requiresContinuousTreatment,
              "Patient continuous treatment requirement"
          )
          : mapNullableBoolean(
              input.requiresContinuousTreatment,
              "Patient continuous treatment requirement"
          );

  const treatmentStartDate =
      requiresContinuousTreatment === true
          ? mapBptDate(
              input.treatmentStartDate,
              "Patient treatment start date"
          )
          : null;

  if (
      pathway === "non_bedridden_patient" &&
      requiresContinuousTreatment === true &&
      treatmentStartDate === null
  ) {
    throw new HttpError(
        422,
        "The patient's treatment start date is required"
    );
  }

  const declaredHasCaregiver =
      mapNullableBoolean(
          input.hasCaregiver,
          "Patient caregiver availability"
      );

  if (
      pathway === "caregiver" &&
      declaredHasCaregiver === false
  ) {
    throw new HttpError(
        422,
        "The caregiver application contains inconsistent caregiver information"
    );
  }

  const hasCaregiver =
      pathway === "caregiver"
          ? true
          : declaredHasCaregiver;

  return {
    fullName,

    identificationNo,

    citizenship,

    residenceCountry,

    relationshipToApplicant,

    isOku,

    okuRegistered,

    hasChronicIllness,

    chronicIllnessDetails: mapNullableText(
        input.chronicIllnessDetails,
        "Patient chronic illness details",
        2000
    ),

    isBedridden,

    requiresContinuousTreatment,

    treatmentStartDate,

    hasCaregiver,
  };
}

// BPT caregiver information
export function mapBptCaregiver(
    input: BptCaregiverMapperInput | null | undefined,
    pathway: BptApplicationPathway,
    applicant: JkmApplicantData
): BptCaregiverData | null {
  // Applicant is applying as a caregiver
  if (pathway === "caregiver") {
    if (input === null || input === undefined) {
      throw new HttpError(
          422,
          "Caregiver information is required"
      );
    }

    const declaredName = mapNullableText(
        input.fullName,
        "Caregiver full name",
        150
    );

    const declaredIdentificationNo =
        mapBptIdentificationNo(
            input.identificationNo,
            applicant.citizenship,
            "Caregiver identification number"
        );

    const applicantIdentificationNo =
        mapBptIdentificationNo(
            applicant.identificationNo,
            applicant.citizenship,
            "Applicant identification number"
        );

    const declaredCitizenship =
        mapNullableCitizenship(
            input.citizenship,
            "Caregiver citizenship"
        );

    if (
        declaredName !== null &&
        declaredName !== applicant.fullName
    ) {
      throw new HttpError(
          422,
          "The caregiver name must match the applicant name"
      );
    }

    if (
        declaredIdentificationNo !== null &&
        declaredIdentificationNo !==
        applicantIdentificationNo
    ) {
      throw new HttpError(
          422,
          "The caregiver identification number must match the applicant identification number"
      );
    }

    if (
        declaredCitizenship !== null &&
        declaredCitizenship !== applicant.citizenship
    ) {
      throw new HttpError(
          422,
          "The caregiver citizenship must match the applicant citizenship"
      );
    }

    const eligiblePersonsCaredFor =
        mapNullableInteger(
            input.eligiblePersonsCaredFor,
            "Eligible persons cared for"
        );

    if (
        eligiblePersonsCaredFor === null ||
        eligiblePersonsCaredFor <= 0
    ) {
      throw new HttpError(
          422,
          "Please provide a valid number of persons cared for"
      );
    }

    return {
      fullName: applicant.fullName,

      identificationNo:
      applicantIdentificationNo,

      citizenship: applicant.citizenship,

      relationship: mapBptRelationship(
          input.relationship,
          "Caregiver relationship"
      ),

      providesIntensiveCare:
          mapRequiredBptBoolean(
              input.providesIntensiveCare,
              "Caregiver intensive care status"
          ),

      eligiblePersonsCaredFor,
    };
  }

  // Applicant is the patient
  // A separate caregiver may or may not exist
  if (input === null || input === undefined) {
    return null;
  }

  const citizenship = mapNullableCitizenship(
      input.citizenship,
      "Caregiver citizenship"
  );

  if (citizenship === null) {
    throw new HttpError(
        422,
        "Caregiver citizenship is required"
    );
  }

  const fullName =
      pathway === "bedridden_patient_without_eligible_caregiver"
          ? mapRequiredText(
              input.fullName,
              "Caregiver full name",
              150
          )
          : mapNullableText(
              input.fullName,
              "Caregiver full name",
              150
          );

  return {
    fullName,

    identificationNo: mapBptIdentificationNo(
        input.identificationNo,
        citizenship,
        "Caregiver identification number"
    ),

    citizenship,

    relationship: mapBptRelationship(
        input.relationship,
        "Caregiver relationship",
        true
    ),

    providesIntensiveCare: mapNullableBoolean(
        input.providesIntensiveCare,
        "Caregiver intensive care status"
    ),

    eligiblePersonsCaredFor: mapNullableInteger(
        input.eligiblePersonsCaredFor,
        "Eligible persons cared for"
    ),
  };
}

// BPT medical confirmation
export function mapBptMedicalConfirmation(
    input: BptMedicalConfirmationMapperInput
): BptMedicalConfirmationData {
  const medicalConfirmationAvailable =
      mapRequiredBptBoolean(
          input.medicalConfirmationAvailable,
          "Medical confirmation availability"
      );

  const medicalConfirmationDate =
      medicalConfirmationAvailable
          ? mapBptDate(
              input.medicalConfirmationDate,
              "Medical confirmation date"
          )
          : null;

  if (
      medicalConfirmationAvailable &&
      medicalConfirmationDate === null
  ) {
    throw new HttpError(
        422,
        "Medical confirmation date is required"
    );
  }

  return {
    medicalConfirmationAvailable,

    medicalConfirmationDate,

    medicalInstitution:
        medicalConfirmationAvailable
            ? mapNullableText(
                input.medicalInstitution,
                "Medical institution",
                150
            )
            : null,

    medicalOfficerName:
        medicalConfirmationAvailable
            ? mapNullableText(
                input.medicalOfficerName,
                "Medical officer name",
                150
            )
            : null,

    diagnosisDetails: mapNullableText(
        input.diagnosisDetails,
        "Medical diagnosis details",
        3000
    ),

    treatmentDetails: mapNullableText(
        input.treatmentDetails,
        "Medical treatment details",
        3000
    ),

    specialistDetails:
        medicalConfirmationAvailable
            ? mapNullableText(
                input.specialistDetails,
                "Medical specialist details",
                2000
            )
            : null,
  };
}

// Validate BPT application pathway
// Validate declaration completeness and consistency
// Do not enforce preliminary eligibility outcomes
function validateBptApplicationPathway(
    pathway: BptApplicationPathway,
    patient: BptPatientData,
    caregiver: BptCaregiverData | null,
    reasonForSelfApplication: BptSelfApplicationReason | null
): void {
  // Patient and caregiver must be different individuals
  if (
      caregiver !== null &&
      patient.identificationNo !== null &&
      caregiver.identificationNo !== null &&
      patient.identificationNo ===
      caregiver.identificationNo
  ) {
    throw new HttpError(
        422,
        "The patient and caregiver must be different individuals"
    );
  }

  // Pathway 1 - Caregiver application
  if (pathway === "caregiver") {
    if (caregiver === null) {
      throw new HttpError(
          422,
          "Caregiver information is required"
      );
    }

    if (caregiver.providesIntensiveCare === null) {
      throw new HttpError(
          422,
          "Please declare whether intensive care is provided"
      );
    }

    if (patient.relationshipToApplicant === null) {
      throw new HttpError(
          422,
          "The patient's relationship to the applicant is required"
      );
    }

    if (patient.hasCaregiver !== true) {
      throw new HttpError(
          422,
          "Inconsistent caregiver information"
      );
    }

    if (reasonForSelfApplication !== null) {
      throw new HttpError(
          422,
          "A reason for self-application is not applicable to the caregiver pathway"
      );
    }

    return;
  }

  // Pathway 2 - Non-bedridden patient
  if (pathway === "non_bedridden_patient") {
    if (patient.isBedridden === null) {
      throw new HttpError(
          422,
          "Please declare the patient's bedridden status"
      );
    }

    if (patient.hasChronicIllness === null) {
      throw new HttpError(
          422,
          "Please declare the patient's chronic illness status"
      );
    }

    if (
        patient.requiresContinuousTreatment === null
    ) {
      throw new HttpError(
          422,
          "Please declare whether the patient requires continuous treatment"
      );
    }

    if (
        patient.requiresContinuousTreatment === true &&
        patient.treatmentStartDate === null
    ) {
      throw new HttpError(
          422,
          "The patient's treatment start date is required"
      );
    }

    if (
        patient.hasCaregiver === true &&
        caregiver === null
    ) {
      throw new HttpError(
          422,
          "Caregiver information is required"
      );
    }

    if (
        patient.hasCaregiver !== true &&
        caregiver !== null
    ) {
      throw new HttpError(
          422,
          "Inconsistent caregiver information"
      );
    }

    if (reasonForSelfApplication !== null) {
      throw new HttpError(
          422,
          "A reason for self-application is not applicable to the non-bedridden patient pathway"
      );
    }

    return;
  }

  // Pathway 3 - Bedridden patient without an eligible caregiver
  if (patient.isBedridden === null) {
    throw new HttpError(
        422,
        "Please declare the patient's bedridden status"
    );
  }

  if (reasonForSelfApplication === null) {
    throw new HttpError(
        422,
        "Please provide a reason for self-application"
    );
  }

  if (reasonForSelfApplication === "no_caregiver") {
    if (
        patient.hasCaregiver !== false ||
        caregiver !== null
    ) {
      throw new HttpError(
          422,
          "Caregiver information must not be provided when no caregiver is declared"
      );
    }

    return;
  }

  if (
      reasonForSelfApplication ===
      "non_malaysian_caregiver"
  ) {
    if (
        patient.hasCaregiver !== true ||
        caregiver === null
    ) {
      throw new HttpError(
          422,
          "Please provide the non-Malaysian caregiver's information"
      );
    }

    if (caregiver.citizenship !== "Non-Malaysian") {
      throw new HttpError(
          422,
          "Please confirm the non-Malaysian caregiver's citizenship"
      );
    }

    if (caregiver.fullName === null) {
      throw new HttpError(
          422,
          "Caregiver full name is required"
      );
    }
  }
}

// BPT program-specific data
export function mapBptProgramSpecificData(
    input: BptSpecificMapperInput,
    applicant: JkmApplicantData,
    applicantResidenceCountry: BptPatientResidenceCountry
): BptProgramSpecificData {
  const applicationPathway =
      mapBptApplicationPathway(
          input.applicationPathway
      );

  const patient = mapBptPatient(
      input.patient,
      applicationPathway,
      applicant,
      applicantResidenceCountry
  );

  const caregiver = mapBptCaregiver(
      input.caregiver,
      applicationPathway,
      applicant
  );

  const reasonForSelfApplication =
      mapBptSelfApplicationReason(
          input.reasonForSelfApplication
      );

  validateBptApplicationPathway(
      applicationPathway,
      patient,
      caregiver,
      reasonForSelfApplication
  );

  return {
    applicationPathway,

    patient,

    caregiver,

    medicalConfirmation:
        mapBptMedicalConfirmation(
            input.medicalConfirmation
        ),

    reasonForSelfApplication,

    additionalRemarks: mapNullableText(
        input.additionalRemarks,
        "Additional BPT remarks",
        3000
    ),
  };
}

// Map applicant health for the BPT application
function mapBptApplicantHealth(
    healthProfile: JkmSourceRecord | null,
    programSpecificData: BptProgramSpecificData
): JkmHealthData {
  const applicantHealth = mapHealth(
      healthProfile
  );

  // The applicant is a caregiver
  // Preserve the applicant's own health information
  if (
      programSpecificData.applicationPathway === "caregiver"
  ) {
    return applicantHealth;
  }

  // The applicant is also the patient
  // Use final application declarations for patient health
  const patient = programSpecificData.patient;

  return {
    ...applicantHealth,

    isOku: patient.isOku,

    okuRegistered: patient.okuRegistered,

    disabilityDescription:
        patient.isOku === true
            ? applicantHealth.disabilityDescription
            : null,

    hasChronicIllness: patient.hasChronicIllness,

    chronicIllnessDetails:
    patient.chronicIllnessDetails,

    isBedridden: patient.isBedridden,

    requiresContinuousTreatment:
    patient.requiresContinuousTreatment,

    treatmentStartDate:
    patient.treatmentStartDate,
  };
}

// Assemble BPT application data
export function mapBptApplicationData(
    input: BptMapperInput
): BptApplicationData {
  // Map shared applicant information
  const commonData = mapCommonApplicationData(
      input,
      "BPT",
      {
        includeHousehold: true,
        requireHouseholdComplete: false,
        includeLivingArrangement: true,
      }
  );

  const applicantResidenceCountry:
      BptPatientResidenceCountry =
      commonData.address.countryCode === "MY"
          ? "Malaysia"
          : "Other";

  const programSpecificData =
      mapBptProgramSpecificData(
          input.bptSpecificData,
          commonData.applicant,
          applicantResidenceCountry
      );

  const applicantHealth =
      mapBptApplicantHealth(
          input.healthProfile,
          programSpecificData
      );

  // Map required BPT application sections
  return {
    ...commonData,

    household: commonData.household ?? {
      members: [],
    },

    health: applicantHealth,

    programSpecificData,
  };
}
