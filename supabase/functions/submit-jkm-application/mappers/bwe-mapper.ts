import { HttpError } from "../../_shared/response.ts";

import {
  mapCommonApplicationData,
  mapHousehold,
  mapLivingArrangement,
  mapNullableBoolean,
  mapNullableText,
  mapNullableNumber,
  mapNullableInteger,
  requireCompleteHousehold,
  type JkmCommonMapperInput,
} from "./common-mapper.ts";

import type {
  BweInstitutionType,
  BweProgramSpecificData,
  BweApplicationData,
  JkmLivingArrangementData,
} from "../jkm-types.ts";

// BWE-specific mapper input
export interface BweSpecificMapperInput {
  hasChildren?: unknown;
  livesWithFamilyOrCaregiver?: unknown;
  dependsOnFamilyOrCaregiver?: unknown;
  familyOrCaregiverMonthlyIncome?: unknown;
  familyOrCaregiverHouseholdSize?: unknown;
  isInInstitution?: unknown;
  institutionType?: unknown;
  careCentreReceivesRationGrant?: unknown;
  careCentreProvidesFreeServices?: unknown;
  incomeDeclarationDetails?: unknown;
  specialConsiderationRequested: unknown;
  specialConsiderationReason?: unknown;
}

export interface BweMapperInput
    extends JkmCommonMapperInput {
  bweSpecificData: BweSpecificMapperInput;
}

// Validate required BWE boolean declarations
function mapRequiredBweBoolean(
    value: unknown,
    fieldName: string
): boolean {
  const declaration = mapNullableBoolean(
      value,
      fieldName
  );

  if (declaration === null) {
    throw new HttpError(
        422,
        `${fieldName} is required`
    );
  }

  return declaration;
}

// Validate BWE institution type
function mapBweInstitutionType(
    value: unknown
): BweInstitutionType {
  const institutionType = mapNullableText(
      value,
      "Institution type",
      100
  );

  if (
      institutionType !== "jkm_institution" &&
      institutionType !== "day_care_centre" &&
      institutionType !== "residential_care_centre" &&
      institutionType !== "other"
  ) {
    throw new HttpError(
        422,
        "A valid institution type is required"
    );
  }

  return institutionType;
}

// BWE program-specific data
export function mapBweProgramSpecificData(
    input: BweSpecificMapperInput
): BweProgramSpecificData {
  // Children declaration
  const hasChildren =
      mapRequiredBweBoolean(
          input.hasChildren,
          "Applicant has children"
      );

  // Family and caregiver support declarations
  const livesWithFamilyOrCaregiver =
      hasChildren === false
          ? mapRequiredBweBoolean(
              input.livesWithFamilyOrCaregiver,
              "Lives with family or caregiver"
          )
          : null;

  const dependsOnFamilyOrCaregiver =
      hasChildren === false
          ? mapRequiredBweBoolean(
              input.dependsOnFamilyOrCaregiver,
              "Depends on family or caregiver"
          )
          : null;

  const hasFamilyOrCaregiverSupport =
      livesWithFamilyOrCaregiver === true ||
      dependsOnFamilyOrCaregiver === true;

  const requiresSupportingHouseholdInformation =
      hasChildren === false &&
      hasFamilyOrCaregiverSupport;

  // Supporting household financial information
  const familyOrCaregiverMonthlyIncome =
      requiresSupportingHouseholdInformation
          ? mapNullableNumber(
              input.familyOrCaregiverMonthlyIncome,
              "Family or caregiver monthly income"
          )
          : null;

  const familyOrCaregiverHouseholdSize =
      requiresSupportingHouseholdInformation
          ? mapNullableInteger(
              input.familyOrCaregiverHouseholdSize,
              "Family or caregiver household size"
          )
          : null;

  if (requiresSupportingHouseholdInformation) {
    if (familyOrCaregiverMonthlyIncome === null) {
      throw new HttpError(
          422,
          "Family or caregiver monthly income is required"
      );
    }

    if (
        familyOrCaregiverHouseholdSize === null ||
        familyOrCaregiverHouseholdSize < 1
    ) {
      throw new HttpError(
          422,
          "Family or caregiver household size must be at least 1"
      );
    }
  }

  // Institutional residence declaration
  const isInInstitution =
      mapRequiredBweBoolean(
          input.isInInstitution,
          "Institution residence status"
      );

  const institutionType =
      isInInstitution
          ? mapBweInstitutionType(
              input.institutionType
          )
          : null;

  const isCareCentre =
      institutionType === "day_care_centre" ||
      institutionType === "residential_care_centre";

  const requiresCareCentreInformation =
      isInInstitution &&
      isCareCentre;

  // Care center declarations
  const careCentreReceivesRationGrant =
      requiresCareCentreInformation
          ? mapRequiredBweBoolean(
              input.careCentreReceivesRationGrant,
              "Care centre receives ration grant"
          )
          : null;

  const careCentreProvidesFreeServices =
      requiresCareCentreInformation
          ? mapRequiredBweBoolean(
              input.careCentreProvidesFreeServices,
              "Care centre provides free services"
          )
          : null;

  // Additional income declaration
  const incomeDeclarationDetails =
      mapNullableText(
          input.incomeDeclarationDetails,
          "Income declaration details",
          3000
      );

  // Special consideration declaration
  const specialConsiderationRequested =
      mapRequiredBweBoolean(
          input.specialConsiderationRequested,
          "Special consideration requested"
      );

  const specialConsiderationReason =
      specialConsiderationRequested
          ? mapNullableText(
              input.specialConsiderationReason,
              "Special consideration reason",
              3000
          )
          : null;

  // A reason is required when special consideration is requested
  if (
      specialConsiderationRequested &&
      specialConsiderationReason === null
  ) {
    throw new HttpError(
        422,
        "Please provide a reason for requesting special consideration"
    );
  }

  return {
    hasChildren,
    livesWithFamilyOrCaregiver,
    dependsOnFamilyOrCaregiver,
    familyOrCaregiverMonthlyIncome,
    familyOrCaregiverHouseholdSize,
    isInInstitution,
    institutionType,
    careCentreReceivesRationGrant,
    careCentreProvidesFreeServices,
    incomeDeclarationDetails,
    specialConsiderationRequested,
    specialConsiderationReason,
  };
}

// Map final BWE living arrangement declarations
function mapBweLivingArrangement(
    input: BweMapperInput,
    programSpecificData: BweProgramSpecificData
): JkmLivingArrangementData {
  const recordedLivingArrangement =
      mapLivingArrangement(
          input.livingArrangement
      );

  // Retain the recorded institution name only when the recorded and declared institution types agree
  const recordedInstitutionMatches =
      recordedLivingArrangement.isInInstitution === true &&
      programSpecificData.isInInstitution === true &&
      recordedLivingArrangement.institutionType ===
      programSpecificData.institutionType;

  // A negative combined declaration excludes both family and caregiver support
  const livesWithFamily =
      programSpecificData.livesWithFamilyOrCaregiver === false
          ? false
          : null;

  const dependsOnFamily =
      programSpecificData.dependsOnFamilyOrCaregiver === false
          ? false
          : null;

  const dependsOnCaregiver =
      programSpecificData.dependsOnFamilyOrCaregiver === false
          ? false
          : null;

  return {
    // The application does not collect a separate arrangement type
    arrangementType: null,

    // Combined declarations cannot establish the individual family or caregiver relationship when the answer is Yes
    livesWithFamily,
    dependsOnFamily,
    dependsOnCaregiver,

    // Use the final application declarations
    isInInstitution: programSpecificData.isInInstitution,

    institutionName:
        recordedInstitutionMatches
            ? recordedLivingArrangement.institutionName
            : null,

    institutionType: programSpecificData.institutionType,
    receivesFreeServices: programSpecificData.careCentreProvidesFreeServices,
    receivesRationGrant: programSpecificData.careCentreReceivesRationGrant,
  };
}

// Assemble BWE application data
export function mapBweApplicationData(
    input: BweMapperInput
): BweApplicationData {
  // BWE requires household information
  requireCompleteHousehold(input);

  // Validate and normalize final BWE declarations
  const programSpecificData =
      mapBweProgramSpecificData(
          input.bweSpecificData
      );

  // Map shared applicant information
  const commonData = mapCommonApplicationData(
      input,
      "BWE"
  );

  // Map required BWE application sections
  return {
    ...commonData,

    household: mapHousehold(
        input.householdMembers
    ),

    livingArrangement: mapBweLivingArrangement(
        input,
        programSpecificData
    ),

    programSpecificData,
  };
}
