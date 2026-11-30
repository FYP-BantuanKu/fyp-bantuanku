import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import BooleanField from "../../../ui/BooleanField";
import Input from "../../../ui/Input";
import Select from "../../../ui/Select";
import Divider from "../../../ui/Divider";
import CollapsibleSection from "../../../layout/CollapsibleSection";

import type {
  BatApplicationSpecificData,
  BatBeneficiaryDeclaration,
  BatBeneficiaryType,
  BatEquipmentDeclaration,
  BatRecommendationDeclaration,
  BatRecommendingAuthority,
  JkmHealthDeclaration,
} from "../../../../types/applications";

interface BatApplicationFormProps {
  data: BatApplicationSpecificData;
  onChange: (data: BatApplicationSpecificData) => void;
  disabled?: boolean;
}

const EQUIPMENT_TYPES = [
  { value: "wheelchair", labelKey: "wheelchair" },
  { value: "hearing_aid", labelKey: "hearingAid" },
  { value: "walking_aid", labelKey: "walkingAid" },
  { value: "prosthetic_limb", labelKey: "prostheticLimb" },
  { value: "orthotic_device", labelKey: "orthoticDevice" },
] as const;

const RELATIONSHIP_TYPES = [
  "spouse",
  "child",
  "parent",
  "sibling",
  "grandchild",
  "other",
] as const;

const RECOMMENDING_AUTHORITIES = [
  { value: "medical_officer", labelKey: "medicalOfficer" },
  { value: "jkm_officer", labelKey: "jkmOfficer" },
  { value: "other", labelKey: "other" },
] as const;

function getEquipmentSelection(
    equipmentType?: string | null,
): string {
  if (!equipmentType) {
    return "";
  }

  return EQUIPMENT_TYPES.some(
      (option) => option.value === equipmentType,
  )
      ? equipmentType
      : "other";
}

export default function BatApplicationForm({
    data,
    onChange,
    disabled = false
}: BatApplicationFormProps) {
  const { t } = useTranslation();

  const { beneficiary, equipment, recommendation } = data;

  const health = beneficiary.health;

  const [equipmentSelection, setEquipmentSelection] = useState(
      getEquipmentSelection(equipment.equipmentType),
  );

  const [estimatedCostText, setEstimatedCostText] = useState(
      equipment.estimatedCost?.toString() ?? "",
  );

  const isApplicantBeneficiary = beneficiary.type === "applicant";
  const isDependentBeneficiary = beneficiary.type === "dependent";

  const hasRecommendation = recommendation.recommendationAvailable === true;
  const hasOtherRecommendingAuthority = recommendation.recommendingAuthority === "other";

  const requiresAdditionalJustification = (equipment.estimatedCost ?? 0) > 20000;

  // Synchronize the equipment selection with restored draft data
  useEffect(() => {
    setEquipmentSelection((previous) => {
      const selection = getEquipmentSelection(
          equipment.equipmentType,
      );

      if (
          previous === "other" &&
          !equipment.equipmentType
      ) {
        return previous;
      }

      return selection;
    });
  }, [equipment.equipmentType]);

  // Synchronize the amount while preserving decimal input
  useEffect(() => {
    setEstimatedCostText((previous) => {
      const amount = equipment.estimatedCost;

      if (amount === null || amount === undefined) {
        return "";
      }

      if (
          previous.trim() !== "" &&
          Number(previous) === amount
      ) {
        return previous;
      }

      return amount.toString();
    });
  }, [equipment.estimatedCost]);

  // Update beneficiary information
  function updateBeneficiary(
      changes: Partial<BatBeneficiaryDeclaration>,
  ): void {
    if (disabled) return;

    onChange({
      ...data,
      beneficiary: {
        ...beneficiary,
        ...changes,
      },
    });
  }

  // Change beneficiary type and clear unrelated personal information
  function updateBeneficiaryType(
      value: string,
  ): void {
    if (disabled) return;

    if (
        value !== "applicant" &&
        value !== "dependent"
    ) {
      return;
    }

    const type: BatBeneficiaryType = value;

    if (beneficiary.type === type) {
      return;
    }

    onChange({
      ...data,

      beneficiary: {
        type,
        fullName: null,
        identificationNo: null,
        relationshipToApplicant: null,
        health: null,
      },

      functionalLimitationDescription: null,
    });
  }

  // Update dependent beneficiary health information
  function updateHealth(
      changes: Partial<JkmHealthDeclaration>,
  ): void {
    if (disabled || !isDependentBeneficiary) {
      return;
    }

    updateBeneficiary({
      health: {
        ...health,
        ...changes,
      },
    });
  }

  // Update equipment information
  function updateEquipment(
      changes: Partial<BatEquipmentDeclaration>,
  ): void {
    if (disabled) return;

    onChange({
      ...data,
      equipment: {
        ...equipment,
        ...changes,
      },
    });
  }

  // Update the selected equipment type
  function updateEquipmentType(
      value: string,
  ): void {
    if (disabled) return;

    if (
        value !== "other" &&
        !EQUIPMENT_TYPES.some(
            (option) => option.value === value,
        )
    ) {
      return;
    }

    if (value === equipmentSelection) {
      return;
    }

    setEquipmentSelection(value);

    updateEquipment({
      equipmentType: value === "other"
          ? null
          : value,
    });
  }

  // Update estimated equipment cost
  function updateEstimatedCost(
      value: string,
  ): void {
    if (disabled) return;

    const normalizedValue = value.replace(/,/g, ".");

    if (!/^\d*(\.\d{0,2})?$/.test(normalizedValue)) {
      return;
    }

    if (
        normalizedValue === "" ||
        normalizedValue === "."
    ) {
      setEstimatedCostText("");
      updateEquipment({
        estimatedCost: null,
      });

      return;
    }

    const amount = Number(normalizedValue);

    if (!Number.isFinite(amount) || amount < 0) {
      return;
    }

    setEstimatedCostText(normalizedValue);

    updateEquipment({
      estimatedCost: amount,
    });
  }

  // Update recommendation information
  function updateRecommendation(
      changes: Partial<BatRecommendationDeclaration>,
  ): void {
    if (disabled) return;

    onChange({
      ...data,
      recommendation: {
        ...recommendation,
        ...changes,
      },
    });
  }

  // Clear recommendation details when no recommendation is available
  function updateRecommendationAvailability(
      value: boolean,
  ): void {
    if (disabled) return;

    if (value) {
      updateRecommendation({
        recommendationAvailable: true,
      });

      return;
    }

    updateRecommendation({
      recommendationAvailable: false,
      recommendingAuthority: null,
      recommendationOfficerName: null,
      recommendationInstitution: null,
      recommendationDetails: null,
    });
  }

  // Update the recommending authority
  function updateRecommendingAuthority(
      value: string,
  ): void {
    if (disabled) return;

    if (
        value !== "medical_officer" &&
        value !== "jkm_officer" &&
        value !== "other"
    ) {
      return;
    }

    const authority: BatRecommendingAuthority = value;

    if (recommendation.recommendingAuthority === authority) {
      return;
    }

    updateRecommendation({
      recommendingAuthority: authority,
      recommendationOfficerName: null,
      recommendationInstitution: null,
      recommendationDetails: null,
    });
  }

  // Update additional justification
  function updateAdditionalJustification(
      value: string,
  ): void {
    if (disabled) return;

    onChange({
      ...data,
      additionalJustification: value.trim() ? value : null,
    });
  }

  return (
      <View className="gap-4">
        <Text className="text-sm text-muted-foreground">
          {t("applications.jkm.programs.bat.description")}
        </Text>

        {/* Beneficiary information */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bat.sections.beneficiary")}
          </Text>

          <Select
              label={t("applications.jkm.programs.bat.fields.beneficiaryType")}
              value={beneficiary.type ?? undefined}
              options={[
                {
                  label: t("applications.jkm.programs.bat.options.beneficiaryType.applicant"),
                  value: "applicant",
                },
                {
                  label: t("applications.jkm.programs.bat.options.beneficiaryType.dependent"),
                  value: "dependent",
                },
              ]}
              onChange={updateBeneficiaryType}
              required
              disabled={disabled}
          />

          {isApplicantBeneficiary && (
              <Text className="text-sm text-muted-foreground">
                {t("applications.jkm.programs.bat.messages.applicantBeneficiary")}
              </Text>
          )}

          {isDependentBeneficiary && (
              <View className="gap-4">
                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bat.messages.dependentBeneficiary")}
                </Text>

                <Input
                    label={t("applications.jkm.programs.bat.fields.fullName")}
                    value={beneficiary.fullName ?? ""}
                    onChangeText={(value) =>
                        updateBeneficiary({
                          fullName: value || null,
                        })
                    }
                    placeholder={t("applications.jkm.form.textPlaceholder")}
                    autoCapitalize="words"
                    maxLength={150}
                    required
                    editable={!disabled}
                />

                <Select
                    label={t("applications.jkm.programs.bat.fields.relationshipToApplicant")}
                    value={beneficiary.relationshipToApplicant ?? undefined}
                    options={RELATIONSHIP_TYPES.map(
                        (relationship) => ({
                          label: t(
                              `applications.jkm.options.relationship.${relationship}`,
                          ),
                          value: relationship,
                        }),
                    )}
                    onChange={(value) =>
                        updateBeneficiary({
                          relationshipToApplicant: value,
                        })
                    }
                    required
                    disabled={disabled}
                />

                <Input
                    label={t("applications.jkm.programs.bat.fields.identificationNo")}
                    value={beneficiary.identificationNo ?? ""}
                    onChangeText={(value) =>
                        updateBeneficiary({
                          identificationNo:
                              value.replace(/\D/g, "").slice(0, 12) || null,
                        })
                    }
                    placeholder="XXXXXXXXXXXX"
                    keyboardType="number-pad"
                    maxLength={12}
                    editable={!disabled}
                />

                {/* Optional dependent health information */}
                <CollapsibleSection
                    title={t("applications.jkm.programs.bat.sections.beneficiaryHealth")}
                    description={t("applications.jkm.form.optional")}
                    defaultExpanded={false}
                >
                  <View className="gap-4">
                    <BooleanField
                        label={t("applications.jkm.health.isOku")}
                        value={health?.isOku}
                        onChange={(value) =>
                            updateHealth({
                              isOku: value,
                              ...(!value
                                  ? {
                                    okuRegistered: null,
                                    disabilityDescription: null,
                                  }
                                  : {}),
                            })
                        }
                        yesLabel={t("common.yes")}
                        noLabel={t("common.no")}
                        disabled={disabled}
                    />

                    {health?.isOku === true && (
                        <>
                          <BooleanField
                              label={t("applications.jkm.health.okuRegistered")}
                              value={health.okuRegistered}
                              onChange={(value) =>
                                  updateHealth({
                                    okuRegistered: value,
                                  })
                              }
                              yesLabel={t("common.yes")}
                              noLabel={t("common.no")}
                              disabled={disabled}
                          />

                          <Input
                              label={t("applications.jkm.health.disabilityDescription")}
                              value={health.disabilityDescription ?? ""}
                              onChangeText={(value) =>
                                  updateHealth({
                                    disabilityDescription: value || null,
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

                    <BooleanField
                        label={t("applications.jkm.health.hasChronicIllness")}
                        value={health?.hasChronicIllness}
                        onChange={(value) =>
                            updateHealth({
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

                    {health?.hasChronicIllness === true && (
                        <Input
                            label={t("applications.jkm.health.chronicIllnessDetails")}
                            value={health.chronicIllnessDetails ?? ""}
                            onChangeText={(value) =>
                                updateHealth({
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
                        value={health?.isBedridden}
                        onChange={(value) =>
                            updateHealth({
                              isBedridden: value,
                            })
                        }
                        yesLabel={t("common.yes")}
                        noLabel={t("common.no")}
                        disabled={disabled}
                    />

                    <BooleanField
                        label={t("applications.jkm.health.requiresContinuousTreatment")}
                        value={health?.requiresContinuousTreatment}
                        onChange={(value) =>
                            updateHealth({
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

                    {health?.requiresContinuousTreatment === true && (
                        <Input
                            label={t("applications.jkm.health.treatmentStartDate")}
                            value={health.treatmentStartDate ?? ""}
                            onChangeText={(value) =>
                                updateHealth({
                                  treatmentStartDate: value || null,
                                })
                            }
                            placeholder="YYYY-MM-DD"
                            autoCapitalize="none"
                            maxLength={10}
                            editable={!disabled}
                        />
                    )}
                  </View>
                </CollapsibleSection>
              </View>
          )}
        </View>

        <Divider />

        {/* Equipment information */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bat.sections.equipment")}
          </Text>

          <Select
              label={t("applications.jkm.programs.bat.fields.equipmentType")}
              value={equipmentSelection || undefined}
              options={[
                ...EQUIPMENT_TYPES.map((option) => ({
                  label: t(
                      `applications.jkm.programs.bat.options.equipmentType.${option.labelKey}`,
                  ),
                  value: option.value,
                })),
                {
                  label: t("applications.jkm.programs.bat.options.equipmentType.other"),
                  value: "other",
                },
              ]}
              onChange={updateEquipmentType}
              required
              disabled={disabled}
          />

          {equipmentSelection === "other" && (
              <Input
                  label={t("applications.jkm.programs.bat.fields.otherEquipmentType")}
                  value={equipment.equipmentType ?? ""}
                  onChangeText={(value) =>
                      updateEquipment({
                        equipmentType: value || null,
                      })
                  }
                  placeholder={t("applications.jkm.form.textPlaceholder")}
                  maxLength={150}
                  required
                  editable={!disabled}
              />
          )}

          <Input
              label={t("applications.jkm.programs.bat.fields.equipmentDescription")}
              value={equipment.equipmentDescription ?? ""}
              onChangeText={(value) =>
                  updateEquipment({
                    equipmentDescription: value || null,
                  })
              }
              placeholder={t("applications.jkm.form.textPlaceholder")}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              maxLength={3000}
              required
              editable={!disabled}
          />

          <Input
              label={t("applications.jkm.programs.bat.fields.purpose")}
              value={equipment.purpose ?? ""}
              onChangeText={(value) =>
                  updateEquipment({
                    purpose: value || null,
                  })
              }
              placeholder={t("applications.jkm.form.textPlaceholder")}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              maxLength={3000}
              required
              editable={!disabled}
          />

          <Input
              label={t("applications.jkm.programs.bat.fields.estimatedCost")}
              value={estimatedCostText}
              onChangeText={updateEstimatedCost}
              placeholder={t("applications.jkm.form.amountPlaceholder")}
              keyboardType="decimal-pad"
              editable={!disabled}
          />

          {requiresAdditionalJustification && (
              <View className="gap-2">
                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bat.messages.highCostEquipment")}
                </Text>

                <Input
                    label={t("applications.jkm.programs.bat.fields.additionalJustification")}
                    value={data.additionalJustification ?? ""}
                    onChangeText={updateAdditionalJustification}
                    placeholder={t("applications.jkm.form.textPlaceholder")}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    maxLength={3000}
                    required
                    editable={!disabled}
                />
              </View>
          )}
        </View>

        <Divider />

        {/* Recommendation information */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bat.sections.recommendation")}
          </Text>

          <BooleanField
              label={t("applications.jkm.programs.bat.fields.recommendationAvailable")}
              value={recommendation.recommendationAvailable}
              onChange={updateRecommendationAvailability}
              yesLabel={t("common.yes")}
              noLabel={t("common.no")}
              disabled={disabled}
          />

          {hasRecommendation && (
              <>
                <Select
                    label={t("applications.jkm.programs.bat.fields.recommendingAuthority")}
                    value={recommendation.recommendingAuthority ?? undefined}
                    options={RECOMMENDING_AUTHORITIES.map(
                        (option) => ({
                          label: t(
                              `applications.jkm.programs.bat.options.recommendingAuthority.${option.labelKey}`,
                          ),
                          value: option.value,
                        }),
                    )}
                    onChange={updateRecommendingAuthority}
                    required
                    disabled={disabled}
                />

                {hasOtherRecommendingAuthority && (
                    <Input
                        label={t("applications.jkm.programs.bat.fields.recommendationDetails")}
                        value={recommendation.recommendationDetails ?? ""}
                        onChangeText={(value) =>
                            updateRecommendation({
                              recommendationDetails: value || null,
                            })
                        }
                        placeholder={t("applications.jkm.form.textPlaceholder")}
                        multiline
                        numberOfLines={3}
                        textAlignVertical="top"
                        maxLength={3000}
                        required
                        editable={!disabled}
                    />
                )}

                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bat.messages.recommendationVerification")}
                </Text>
              </>
          )}
        </View>

        <Divider />

        {/* Optional additional information */}
        <CollapsibleSection
            title={t("applications.jkm.programs.bat.sections.additionalInformation")}
            description={t("applications.jkm.form.optional")}
            defaultExpanded={false}
        >
          <View className="gap-4">
            <Input
                label={t("applications.jkm.programs.bat.fields.supplierName")}
                value={equipment.supplierName ?? ""}
                onChangeText={(value) =>
                    updateEquipment({
                      supplierName: value || null,
                    })
                }
                placeholder={t("applications.jkm.form.textPlaceholder")}
                maxLength={200}
                editable={!disabled}
            />

            <BooleanField
                label={t("applications.jkm.programs.bat.fields.quotationAvailable")}
                value={equipment.quotationAvailable}
                onChange={(value) =>
                    updateEquipment({
                      quotationAvailable: value,
                    })
                }
                yesLabel={t("common.yes")}
                noLabel={t("common.no")}
                disabled={disabled}
            />

            <Input
                label={t("applications.jkm.programs.bat.fields.functionalLimitationDescription")}
                value={data.functionalLimitationDescription ?? ""}
                onChangeText={(value) => {
                  if (disabled) return;

                  onChange({
                    ...data,
                    functionalLimitationDescription: value || null,
                  });
                }}
                placeholder={t("applications.jkm.form.textPlaceholder")}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                maxLength={3000}
                editable={!disabled}
            />

            {hasRecommendation && (
                <>
                  <Input
                      label={t("applications.jkm.programs.bat.fields.recommendationOfficerName")}
                      value={recommendation.recommendationOfficerName ?? ""}
                      onChangeText={(value) =>
                          updateRecommendation({
                            recommendationOfficerName: value || null,
                          })
                      }
                      placeholder={t("applications.jkm.form.textPlaceholder")}
                      maxLength={150}
                      editable={!disabled}
                  />

                  <Input
                      label={t("applications.jkm.programs.bat.fields.recommendationInstitution")}
                      value={recommendation.recommendationInstitution ?? ""}
                      onChangeText={(value) =>
                          updateRecommendation({
                            recommendationInstitution: value || null,
                          })
                      }
                      placeholder={t("applications.jkm.form.textPlaceholder")}
                      maxLength={200}
                      editable={!disabled}
                  />

                  {!hasOtherRecommendingAuthority && (
                      <Input
                          label={t("applications.jkm.programs.bat.fields.recommendationDetails")}
                          value={recommendation.recommendationDetails ?? ""}
                          onChangeText={(value) =>
                              updateRecommendation({
                                recommendationDetails: value || null,
                              })
                          }
                          placeholder={t("applications.jkm.form.textPlaceholder")}
                          multiline
                          numberOfLines={3}
                          textAlignVertical="top"
                          maxLength={3000}
                          editable={!disabled}
                      />
                  )}
                </>
            )}

            {!requiresAdditionalJustification && (
                <Input
                    label={t("applications.jkm.programs.bat.fields.additionalJustification")}
                    value={data.additionalJustification ?? ""}
                    onChangeText={updateAdditionalJustification}
                    placeholder={t("applications.jkm.form.textPlaceholder")}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    maxLength={3000}
                    editable={!disabled}
                />
            )}
          </View>
        </CollapsibleSection>
      </View>
  );
}
