import {Text, View} from "react-native";
import {useTranslation} from "react-i18next";

import BooleanField from "../../../ui/BooleanField";
import Input from "../../../ui/Input";
import Select from "../../../ui/Select";
import Divider from "../../../ui/Divider";
import CollapsibleSection from "../../../layout/CollapsibleSection";

import type {
  BptApplicationPathway,
  BptApplicationSpecificData,
  BptCaregiverDeclaration,
  BptMedicalConfirmationDeclaration,
  BptPatientDeclaration,
  BptSelfApplicationReason,
} from "../../../../types/applications";

interface BptApplicationFormProps {
  data: BptApplicationSpecificData;
  onChange: (data: BptApplicationSpecificData) => void;
  disabled?: boolean;
}

const APPLICATION_PATHWAYS = [
  {
    value: "caregiver",
    labelKey: "caregiver",
  },
  {
    value: "non_bedridden_patient",
    labelKey: "nonBedriddenPatient",
  },
  {
    value: "bedridden_patient_without_eligible_caregiver",
    labelKey: "bedriddenPatientWithoutEligibleCaregiver",
  },
] as const;

const SELF_APPLICATION_REASONS = [
  {
    value: "no_caregiver",
    labelKey: "noCaregiver",
  },
  {
    value: "non_malaysian_caregiver",
    labelKey: "nonMalaysianCaregiver",
  },
] as const;

const CITIZENSHIP_OPTIONS = [
  {
    value: "Malaysian",
    labelKey: "malaysian",
  },
  {
    value: "Non-Malaysian",
    labelKey: "nonMalaysian",
  },
] as const;

const RESIDENCE_OPTIONS = [
  {
    value: "Malaysia",
    labelKey: "malaysia",
  },
  {
    value: "Other",
    labelKey: "other",
  },
] as const;

const RELATIONSHIP_TYPES = [
  "spouse",
  "child",
  "parent",
  "sibling",
  "grandchild",
  "grandparent",
  "other",
] as const;

function getCaregiverRelationship(
    relationship?: string | null,
): string | null {
  switch (relationship) {
    case "spouse":
      return "spouse";

    case "child":
      return "parent";

    case "parent":
      return "child";

    case "sibling":
      return "sibling";

    case "grandchild":
      return "grandparent";

    case "grandparent":
      return "grandchild";

    case "other":
      return "other";

    default:
      return null;
  }
}

export default function BptApplicationForm({
    data,
    onChange,
    disabled = false
}: BptApplicationFormProps) {
  const { t } = useTranslation();

  const {
    applicationPathway,
    patient,
    caregiver,
    medicalConfirmation,
    reasonForSelfApplication,
  } = data;

  const isCaregiverApplication = applicationPathway === "caregiver";
  const isNonBedriddenPatientApplication = applicationPathway === "non_bedridden_patient";
  const isBedriddenPatientApplication = applicationPathway === "bedridden_patient_without_eligible_caregiver";
  const isSelfApplication = isNonBedriddenPatientApplication || isBedriddenPatientApplication;
  const hasSelectedPathway = isCaregiverApplication || isSelfApplication;
  const hasCaregiver = patient.hasCaregiver === true;
  const hasMedicalConfirmation = medicalConfirmation.medicalConfirmationAvailable === true;
  const hasNonMalaysianCaregiver = isBedriddenPatientApplication && reasonForSelfApplication === "non_malaysian_caregiver";
  const showExternalCaregiverInformation = (isNonBedriddenPatientApplication && hasCaregiver) || hasNonMalaysianCaregiver;
  const requiresOkuDeclaration = isCaregiverApplication || isBedriddenPatientApplication;

  // Update the application pathway and clear unrelated declarations
  function updateApplicationPathway(
      value: string,
  ): void {
    if (disabled) return;

    if (
        value !== "caregiver" &&
        value !== "non_bedridden_patient" &&
        value !== "bedridden_patient_without_eligible_caregiver"
    ) {
      return;
    }

    const pathway: BptApplicationPathway = value;

    if (applicationPathway === pathway) {
      return;
    }

    const nextIsCaregiver = pathway === "caregiver";
    const isSamePatient = isSelfApplication && !nextIsCaregiver;

    const nextPatient: BptPatientDeclaration = {
      fullName: null,
      identificationNo: null,
      citizenship: null,
      residenceCountry: null,
      relationshipToApplicant: nextIsCaregiver
          ? null
          : "self",

      isOku: isSamePatient
          ? patient.isOku ?? null
          : null,

      okuRegistered:
          isSamePatient && patient.isOku === true
              ? patient.okuRegistered ?? null
              : null,

      hasChronicIllness: isSamePatient
          ? patient.hasChronicIllness ?? null
          : null,

      chronicIllnessDetails:
          isSamePatient && patient.hasChronicIllness === true
              ? patient.chronicIllnessDetails ?? null
              : null,

      isBedridden: isSamePatient
          ? patient.isBedridden ?? null
          : null,

      requiresContinuousTreatment: isSamePatient
          ? patient.requiresContinuousTreatment ?? null
          : null,

      treatmentStartDate:
          isSamePatient &&
          patient.requiresContinuousTreatment === true
              ? patient.treatmentStartDate ?? null
              : null,

      hasCaregiver: nextIsCaregiver
          ? true
          : null,
    };

    onChange({
      ...data,
      applicationPathway: pathway,
      patient: nextPatient,
      caregiver: nextIsCaregiver
          ? {
            fullName: null,
            identificationNo: null,
            citizenship: null,
            relationship: null,
            providesIntensiveCare: null,
            eligiblePersonsCaredFor: null,
          }
          : null,
      reasonForSelfApplication: null,
      medicalConfirmation: isSamePatient
          ? medicalConfirmation
          : {
            medicalConfirmationAvailable: null,
            medicalConfirmationDate: null,
            medicalInstitution: null,
            medicalOfficerName: null,
            diagnosisDetails: null,
            treatmentDetails: null,
            specialistDetails: null,
          },
    });
  }

  // Update patient information
  function updatePatient(
      changes: Partial<BptPatientDeclaration>,
  ): void {
    if (disabled || !hasSelectedPathway) {
      return;
    }

    onChange({
      ...data,
      patient: {
        ...patient,
        ...changes,
      },
    });
  }

  // Update patient citizenship
  function updatePatientCitizenship(
      value: string,
  ): void {
    if (disabled || !isCaregiverApplication) {
      return;
    }

    if (
        value !== "Malaysian" &&
        value !== "Non-Malaysian"
    ) {
      return;
    }

    updatePatient({
      citizenship: value,
    });
  }

  // Update patient residence
  function updatePatientResidence(
      value: string,
  ): void {
    if (disabled || !isCaregiverApplication) {
      return;
    }

    if (
        value !== "Malaysia" &&
        value !== "Other"
    ) {
      return;
    }

    updatePatient({
      residenceCountry: value,
    });
  }

  // Update patient relationship and derive caregiver relationship
  function updatePatientRelationship(
      value: string,
  ): void {
    if (disabled || !isCaregiverApplication) {
      return;
    }

    if (
        !RELATIONSHIP_TYPES.some(
            (relationship) => relationship === value,
        )
    ) {
      return;
    }

    onChange({
      ...data,

      patient: {
        ...patient,
        relationshipToApplicant: value,
      },

      caregiver: {
        ...caregiver,
        relationship: getCaregiverRelationship(value),
      },
    });
  }

  // Update caregiver information
  function updateCaregiver(
      changes: Partial<BptCaregiverDeclaration>,
  ): void {
    if (
        disabled ||
        (!isCaregiverApplication &&
            !showExternalCaregiverInformation)
    ) {
      return;
    }

    onChange({
      ...data,
      caregiver: {
        ...caregiver,
        ...changes,
      },
    });
  }

  // Update caregiver availability for non-bedridden patients
  function updateCaregiverAvailability(
      value: boolean,
  ): void {
    if (
        disabled ||
        !isNonBedriddenPatientApplication
    ) {
      return;
    }

    onChange({
      ...data,

      patient: {
        ...patient,
        hasCaregiver: value,
      },

      caregiver: value
          ? {
            ...caregiver,
            eligiblePersonsCaredFor: null,
          }
          : null,

      reasonForSelfApplication: null,
    });
  }

  // Update the reason for a bedridden patient's self-application
  function updateSelfApplicationReason(
      value: string,
  ): void {
    if (
        disabled ||
        !isBedriddenPatientApplication
    ) {
      return;
    }

    if (
        value !== "no_caregiver" &&
        value !== "non_malaysian_caregiver"
    ) {
      return;
    }

    const reason: BptSelfApplicationReason = value;

    if (reasonForSelfApplication === reason) {
      return;
    }

    const nextHasCaregiver =
        reason === "non_malaysian_caregiver";

    onChange({
      ...data,

      reasonForSelfApplication: reason,

      patient: {
        ...patient,
        hasCaregiver: nextHasCaregiver,
      },

      caregiver: nextHasCaregiver
          ? {
            fullName: null,
            identificationNo: null,
            citizenship: "Non-Malaysian",
            relationship: null,
            providesIntensiveCare: null,
            eligiblePersonsCaredFor: null,
          }
          : null,
    });
  }

  // Update caregiver citizenship
  function updateCaregiverCitizenship(
      value: string,
  ): void {
    if (
        disabled ||
        !isNonBedriddenPatientApplication ||
        !hasCaregiver
    ) {
      return;
    }

    if (
        value !== "Malaysian" &&
        value !== "Non-Malaysian"
    ) {
      return;
    }

    updateCaregiver({
      citizenship: value,
    });
  }

  // Update the number of patients receiving care
  function updateEligiblePersonsCaredFor(
      value: string,
  ): void {
    if (disabled || !isCaregiverApplication) {
      return;
    }

    if (!/^\d*$/.test(value)) {
      return;
    }

    if (value === "") {
      updateCaregiver({
        eligiblePersonsCaredFor: null,
      });

      return;
    }

    const count = Number(value);

    if (
        !Number.isSafeInteger(count) ||
        count < 0
    ) {
      return;
    }

    updateCaregiver({
      eligiblePersonsCaredFor: count,
    });
  }

  // Update medical confirmation information
  function updateMedicalConfirmation(
      changes: Partial<BptMedicalConfirmationDeclaration>,
  ): void {
    if (disabled || !hasSelectedPathway) {
      return;
    }

    onChange({
      ...data,
      medicalConfirmation: {
        ...medicalConfirmation,
        ...changes,
      },
    });
  }

  // Clear document-specific information when confirmation is unavailable
  function updateMedicalConfirmationAvailability(
      value: boolean,
  ): void {
    if (disabled || !hasSelectedPathway) {
      return;
    }

    if (value) {
      updateMedicalConfirmation({
        medicalConfirmationAvailable: true,
      });

      return;
    }

    updateMedicalConfirmation({
      medicalConfirmationAvailable: false,
      medicalConfirmationDate: null,
      medicalInstitution: null,
      medicalOfficerName: null,
      specialistDetails: null,
    });
  }

  // Update additional remarks
  function updateAdditionalRemarks(
      value: string,
  ): void {
    if (disabled) return;

    onChange({
      ...data,
      additionalRemarks: value || null,
    });
  }

  return (
      <View className="gap-4">
        <Text className="text-sm text-muted-foreground">
          {t("applications.jkm.programs.bpt.description")}
        </Text>

        {/* Application pathway */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bpt.sections.applicationPathway")}
          </Text>

          <Select
              label={t("applications.jkm.programs.bpt.fields.applicationPathway")}
              value={applicationPathway ?? undefined}
              options={APPLICATION_PATHWAYS.map(
                  (option) => ({
                    label: t(
                        `applications.jkm.programs.bpt.options.applicationPathway.${option.labelKey}`,
                    ),
                    value: option.value,
                  }),
              )}
              onChange={updateApplicationPathway}
              required
              disabled={disabled}
          />

          {isCaregiverApplication && (
              <Text className="text-sm text-muted-foreground">
                {t("applications.jkm.programs.bpt.messages.caregiverPathway")}
              </Text>
          )}

          {isNonBedriddenPatientApplication && (
              <Text className="text-sm text-muted-foreground">
                {t("applications.jkm.programs.bpt.messages.nonBedriddenPatientPathway")}
              </Text>
          )}

          {isBedriddenPatientApplication && (
              <Text className="text-sm text-muted-foreground">
                {t("applications.jkm.programs.bpt.messages.bedriddenPatientPathway")}
              </Text>
          )}
        </View>

        {hasSelectedPathway && (
            <>
              <Divider />

              {/* Patient information */}
              <View className="gap-4">
                <Text className="text-base font-semibold text-foreground">
                  {t("applications.jkm.programs.bpt.sections.patient")}
                </Text>

                {isSelfApplication && (
                    <Text className="text-sm text-muted-foreground">
                      {t("applications.jkm.programs.bpt.messages.patientPathway")}
                    </Text>
                )}

                {isCaregiverApplication && (
                    <>
                      <Text className="text-sm text-muted-foreground">
                        {t("applications.jkm.programs.bpt.messages.patientInformation")}
                      </Text>

                      <Input
                          label={t("applications.jkm.programs.bpt.fields.patient.fullName")}
                          value={patient.fullName ?? ""}
                          onChangeText={(value) =>
                              updatePatient({
                                fullName: value || null,
                              })
                          }
                          placeholder={t("applications.jkm.form.textPlaceholder")}
                          autoCapitalize="words"
                          maxLength={150}
                          required
                          editable={!disabled}
                      />

                      <Input
                          label={t("applications.jkm.programs.bpt.fields.patient.identificationNo")}
                          value={patient.identificationNo ?? ""}
                          onChangeText={(value) =>
                              updatePatient({
                                identificationNo: value || null,
                              })
                          }
                          placeholder={t("applications.jkm.form.textPlaceholder")}
                          autoCapitalize="characters"
                          maxLength={30}
                          required
                          editable={!disabled}
                      />

                      <Select
                          label={t("applications.jkm.programs.bpt.fields.patient.citizenship")}
                          value={patient.citizenship ?? undefined}
                          options={CITIZENSHIP_OPTIONS.map(
                              (option) => ({
                                label: t(
                                    `applications.jkm.options.citizenship.${option.labelKey}`,
                                ),
                                value: option.value,
                              }),
                          )}
                          onChange={updatePatientCitizenship}
                          required
                          disabled={disabled}
                      />

                      <Select
                          label={t("applications.jkm.programs.bpt.fields.patient.residenceCountry")}
                          value={patient.residenceCountry ?? undefined}
                          options={RESIDENCE_OPTIONS.map(
                              (option) => ({
                                label: t(
                                    `applications.jkm.programs.bpt.options.residenceCountry.${option.labelKey}`,
                                ),
                                value: option.value,
                              }),
                          )}
                          onChange={updatePatientResidence}
                          required
                          disabled={disabled}
                      />

                      <Select
                          label={t("applications.jkm.programs.bpt.fields.patient.relationshipToApplicant")}
                          value={patient.relationshipToApplicant ?? undefined}
                          options={RELATIONSHIP_TYPES.map(
                              (relationship) => ({
                                label: t(
                                    `applications.jkm.options.relationship.${relationship}`,
                                ),
                                value: relationship,
                              }),
                          )}
                          onChange={updatePatientRelationship}
                          required
                          disabled={disabled}
                      />
                    </>
                )}
              </View>

              <Divider />

              {/* Patient health information */}
              <View className="gap-4">
                <Text className="text-base font-semibold text-foreground">
                  {t("applications.jkm.programs.bpt.sections.patientHealth")}
                </Text>

                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bpt.messages.patientHealthDeclaration")}
                </Text>

                <BooleanField
                    label={t("applications.jkm.health.isOku")}
                    value={patient.isOku}
                    onChange={(value) =>
                        updatePatient({
                          isOku: value,
                          ...(!value
                              ? {
                                okuRegistered: null,
                              }
                              : {}),
                        })
                    }
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                {requiresOkuDeclaration && (
                    <Text className="text-xs text-muted-foreground">
                      {t("applications.jkm.programs.bpt.messages.okuDeclarationRequired")}
                    </Text>
                )}

                {patient.isOku === true && (
                    <BooleanField
                        label={t("applications.jkm.health.okuRegistered")}
                        value={patient.okuRegistered}
                        onChange={(value) =>
                            updatePatient({
                              okuRegistered: value,
                            })
                        }
                        yesLabel={t("common.yes")}
                        noLabel={t("common.no")}
                        disabled={disabled}
                    />
                )}

                <BooleanField
                    label={t("applications.jkm.health.hasChronicIllness")}
                    value={patient.hasChronicIllness}
                    onChange={(value) =>
                        updatePatient({
                          hasChronicIllness: value,
                          ...(!value
                              ? {
                                chronicIllnessDetails: null,
                              }
                              : {}),
                        })
                    }
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                {patient.hasChronicIllness === true && (
                    <Input
                        label={t("applications.jkm.health.chronicIllnessDetails")}
                        value={patient.chronicIllnessDetails ?? ""}
                        onChangeText={(value) =>
                            updatePatient({
                              chronicIllnessDetails: value || null,
                            })
                        }
                        placeholder={t("applications.jkm.form.textPlaceholder")}
                        multiline
                        numberOfLines={3}
                        textAlignVertical="top"
                        maxLength={2000}
                        editable={!disabled}
                    />
                )}

                <BooleanField
                    label={t("applications.jkm.health.isBedridden")}
                    value={patient.isBedridden}
                    onChange={(value) =>
                        updatePatient({
                          isBedridden: value,
                        })
                    }
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                <BooleanField
                    label={t("applications.jkm.health.requiresContinuousTreatment")}
                    value={patient.requiresContinuousTreatment}
                    onChange={(value) =>
                        updatePatient({
                          requiresContinuousTreatment: value,
                          ...(!value
                              ? {
                                treatmentStartDate: null,
                              }
                              : {}),
                        })
                    }
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                {isNonBedriddenPatientApplication && (
                    <Text className="text-xs text-muted-foreground">
                      {t("applications.jkm.programs.bpt.messages.continuousTreatmentDeclarationRequired")}
                    </Text>
                )}

                {patient.requiresContinuousTreatment === true && (
                    <Input
                        label={t("applications.jkm.health.treatmentStartDate")}
                        value={patient.treatmentStartDate ?? ""}
                        onChangeText={(value) =>
                            updatePatient({
                              treatmentStartDate: value || null,
                            })
                        }
                        placeholder="YYYY-MM-DD"
                        autoCapitalize="none"
                        maxLength={10}
                        required={isNonBedriddenPatientApplication}
                        editable={!disabled}
                    />
                )}
              </View>

              <Divider />

              {/* Caregiver information */}
              <View className="gap-4">
                <Text className="text-base font-semibold text-foreground">
                  {t("applications.jkm.programs.bpt.sections.caregiver")}
                </Text>

                {isCaregiverApplication && (
                    <>
                      <Text className="text-sm text-muted-foreground">
                        {t("applications.jkm.programs.bpt.messages.applicantIsCaregiver")}
                      </Text>

                      {caregiver?.relationship && (
                          <View className="gap-1">
                            <Text className="text-sm font-medium text-foreground">
                              {t("applications.jkm.programs.bpt.fields.caregiver.relationship")}
                            </Text>

                            <Text className="text-sm text-muted-foreground">
                              {t(
                                  `applications.jkm.options.relationship.${caregiver.relationship}`,
                              )}
                            </Text>
                          </View>
                      )}

                      <BooleanField
                          label={t("applications.jkm.programs.bpt.fields.caregiver.providesIntensiveCare")}
                          value={caregiver?.providesIntensiveCare}
                          onChange={(value) =>
                              updateCaregiver({
                                providesIntensiveCare: value,
                              })
                          }
                          yesLabel={t("common.yes")}
                          noLabel={t("common.no")}
                          disabled={disabled}
                      />

                      <Input
                          label={t("applications.jkm.programs.bpt.fields.caregiver.eligiblePersonsCaredFor")}
                          value={
                              caregiver?.eligiblePersonsCaredFor?.toString() ?? ""
                          }
                          onChangeText={updateEligiblePersonsCaredFor}
                          placeholder="1"
                          keyboardType="number-pad"
                          required
                          editable={!disabled}
                      />

                      <Text className="text-sm text-muted-foreground">
                        {t("applications.jkm.programs.bpt.messages.multiplePatientsVerification")}
                      </Text>
                    </>
                )}

                {isNonBedriddenPatientApplication && (
                    <BooleanField
                        label={t("applications.jkm.programs.bpt.fields.patient.hasCaregiver")}
                        value={patient.hasCaregiver}
                        onChange={updateCaregiverAvailability}
                        yesLabel={t("common.yes")}
                        noLabel={t("common.no")}
                        disabled={disabled}
                    />
                )}

                {isBedriddenPatientApplication && (
                    <Select
                        label={t("applications.jkm.programs.bpt.fields.reasonForSelfApplication")}
                        value={reasonForSelfApplication ?? undefined}
                        options={SELF_APPLICATION_REASONS.map(
                            (option) => ({
                              label: t(
                                  `applications.jkm.programs.bpt.options.reasonForSelfApplication.${option.labelKey}`,
                              ),
                              value: option.value,
                            }),
                        )}
                        onChange={updateSelfApplicationReason}
                        required
                        disabled={disabled}
                    />
                )}

                {isBedriddenPatientApplication &&
                    reasonForSelfApplication === "no_caregiver" && (
                        <Text className="text-sm text-muted-foreground">
                          {t("applications.jkm.programs.bpt.messages.noCaregiver")}
                        </Text>
                    )}

                {showExternalCaregiverInformation && (
                    <>
                      <Input
                          label={t("applications.jkm.programs.bpt.fields.caregiver.fullName")}
                          value={caregiver?.fullName ?? ""}
                          onChangeText={(value) =>
                              updateCaregiver({
                                fullName: value || null,
                              })
                          }
                          placeholder={t("applications.jkm.form.textPlaceholder")}
                          autoCapitalize="words"
                          maxLength={150}
                          required={hasNonMalaysianCaregiver}
                          editable={!disabled}
                      />

                      <Input
                          label={t("applications.jkm.programs.bpt.fields.caregiver.identificationNo")}
                          value={caregiver?.identificationNo ?? ""}
                          onChangeText={(value) =>
                              updateCaregiver({
                                identificationNo: value || null,
                              })
                          }
                          placeholder={t("applications.jkm.form.textPlaceholder")}
                          autoCapitalize="characters"
                          maxLength={30}
                          editable={!disabled}
                      />

                      {isNonBedriddenPatientApplication && (
                          <Select
                              label={t("applications.jkm.programs.bpt.fields.caregiver.citizenship")}
                              value={caregiver?.citizenship ?? undefined}
                              options={CITIZENSHIP_OPTIONS.map(
                                  (option) => ({
                                    label: t(
                                        `applications.jkm.options.citizenship.${option.labelKey}`,
                                    ),
                                    value: option.value,
                                  }),
                              )}
                              onChange={updateCaregiverCitizenship}
                              required
                              disabled={disabled}
                          />
                      )}

                      {hasNonMalaysianCaregiver && (
                          <View className="gap-1">
                            <Text className="text-sm font-medium text-foreground">
                              {t("applications.jkm.programs.bpt.fields.caregiver.citizenship")}
                            </Text>

                            <Text className="text-sm text-muted-foreground">
                              {t("applications.jkm.options.citizenship.nonMalaysian")}
                            </Text>
                          </View>
                      )}

                      <Select
                          label={t("applications.jkm.programs.bpt.fields.caregiver.relationship")}
                          value={caregiver?.relationship ?? undefined}
                          options={RELATIONSHIP_TYPES.map(
                              (relationship) => ({
                                label: t(
                                    `applications.jkm.options.relationship.${relationship}`,
                                ),
                                value: relationship,
                              }),
                          )}
                          onChange={(value) =>
                              updateCaregiver({
                                relationship: value,
                              })
                          }
                          required
                          disabled={disabled}
                      />

                      <BooleanField
                          label={t("applications.jkm.programs.bpt.fields.caregiver.providesIntensiveCare")}
                          value={caregiver?.providesIntensiveCare}
                          onChange={(value) =>
                              updateCaregiver({
                                providesIntensiveCare: value,
                              })
                          }
                          yesLabel={t("common.yes")}
                          noLabel={t("common.no")}
                          disabled={disabled}
                      />
                    </>
                )}
              </View>

              <Divider />

              {/* Medical confirmation */}
              <View className="gap-4">
                <Text className="text-base font-semibold text-foreground">
                  {t("applications.jkm.programs.bpt.sections.medicalConfirmation")}
                </Text>

                <BooleanField
                    label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.medicalConfirmationAvailable")}
                    value={medicalConfirmation.medicalConfirmationAvailable}
                    onChange={updateMedicalConfirmationAvailability}
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                {hasMedicalConfirmation && (
                    <>
                      <Input
                          label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.medicalConfirmationDate")}
                          value={medicalConfirmation.medicalConfirmationDate ?? ""}
                          onChangeText={(value) =>
                              updateMedicalConfirmation({
                                medicalConfirmationDate: value || null,
                              })
                          }
                          placeholder="YYYY-MM-DD"
                          autoCapitalize="none"
                          maxLength={10}
                          required
                          editable={!disabled}
                      />

                      <Text className="text-sm text-muted-foreground">
                        {t("applications.jkm.programs.bpt.messages.medicalConfirmationValidity")}
                      </Text>
                    </>
                )}

                {medicalConfirmation.medicalConfirmationAvailable === false && (
                    <Text className="text-sm text-muted-foreground">
                      {t("applications.jkm.programs.bpt.messages.medicalConfirmationUnavailable")}
                    </Text>
                )}
              </View>

              <Divider />

              {/* Optional additional information */}
              <CollapsibleSection
                  title={t("applications.jkm.programs.bpt.sections.additionalInformation")}
                  description={t("applications.jkm.form.optional")}
                  defaultExpanded={false}
              >
                <View className="gap-4">
                  {hasMedicalConfirmation && (
                      <>
                        <Input
                            label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.medicalInstitution")}
                            value={medicalConfirmation.medicalInstitution ?? ""}
                            onChangeText={(value) =>
                                updateMedicalConfirmation({
                                  medicalInstitution: value || null,
                                })
                            }
                            placeholder={t("applications.jkm.form.textPlaceholder")}
                            maxLength={200}
                            editable={!disabled}
                        />

                        <Input
                            label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.medicalOfficerName")}
                            value={medicalConfirmation.medicalOfficerName ?? ""}
                            onChangeText={(value) =>
                                updateMedicalConfirmation({
                                  medicalOfficerName: value || null,
                                })
                            }
                            placeholder={t("applications.jkm.form.textPlaceholder")}
                            maxLength={150}
                            editable={!disabled}
                        />

                        <Input
                            label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.specialistDetails")}
                            value={medicalConfirmation.specialistDetails ?? ""}
                            onChangeText={(value) =>
                                updateMedicalConfirmation({
                                  specialistDetails: value || null,
                                })
                            }
                            placeholder={t("applications.jkm.form.textPlaceholder")}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                            maxLength={2000}
                            editable={!disabled}
                        />
                      </>
                  )}

                  <Input
                      label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.diagnosisDetails")}
                      value={medicalConfirmation.diagnosisDetails ?? ""}
                      onChangeText={(value) =>
                          updateMedicalConfirmation({
                            diagnosisDetails: value || null,
                          })
                      }
                      placeholder={t("applications.jkm.form.textPlaceholder")}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      maxLength={3000}
                      editable={!disabled}
                  />

                  <Input
                      label={t("applications.jkm.programs.bpt.fields.medicalConfirmation.treatmentDetails")}
                      value={medicalConfirmation.treatmentDetails ?? ""}
                      onChangeText={(value) =>
                          updateMedicalConfirmation({
                            treatmentDetails: value || null,
                          })
                      }
                      placeholder={t("applications.jkm.form.textPlaceholder")}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      maxLength={3000}
                      editable={!disabled}
                  />

                  <Input
                      label={t("applications.jkm.programs.bpt.fields.additionalRemarks")}
                      value={data.additionalRemarks ?? ""}
                      onChangeText={updateAdditionalRemarks}
                      placeholder={t("applications.jkm.form.textPlaceholder")}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      maxLength={3000}
                      editable={!disabled}
                  />
                </View>
              </CollapsibleSection>
            </>
        )}
      </View>
  );
}
