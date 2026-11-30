import {useEffect, useState} from "react";
import {Text, View} from "react-native";
import {useTranslation} from "react-i18next";

import BooleanField from "../../../ui/BooleanField";
import Input from "../../../ui/Input";
import Select from "../../../ui/Select";
import Divider from "../../../ui/Divider";
import CollapsibleSection from "../../../layout/CollapsibleSection";

import type {
  BweApplicationSpecificData,
  BweInstitutionType,
} from "../../../../types/applications";

interface BweApplicationFormProps {
  data: BweApplicationSpecificData;
  onChange: (data: BweApplicationSpecificData) => void;
  disabled?: boolean;
}

const INSTITUTION_TYPES = [
  {
    value: "jkm_institution",
    labelKey: "jkmInstitution",
  },
  {
    value: "day_care_centre",
    labelKey: "dayCareCentre",
  },
  {
    value: "residential_care_centre",
    labelKey: "residentialCareCentre",
  },
  {
    value: "other",
    labelKey: "other",
  },
] as const;

export default function BweApplicationForm({
    data,
    onChange,
    disabled = false
}: BweApplicationFormProps) {
  const { t } = useTranslation();

  const {
    hasChildren,
    livesWithFamilyOrCaregiver,
    dependsOnFamilyOrCaregiver,
    familyOrCaregiverMonthlyIncome,
    familyOrCaregiverHouseholdSize,
    isInInstitution,
    institutionType,
    careCentreReceivesRationGrant,
    careCentreProvidesFreeServices,
    specialConsiderationRequested,
  } = data;

  const hasNoChildren = hasChildren === false;

  const hasFamilyOrCaregiverSupport =
      livesWithFamilyOrCaregiver === true ||
      dependsOnFamilyOrCaregiver === true;

  const showSupportingHouseholdInformation =
      hasNoChildren && hasFamilyOrCaregiverSupport;

  const showInstitutionInformation =
      isInInstitution === true;

  const isCareCentre =
      institutionType === "day_care_centre" ||
      institutionType === "residential_care_centre";

  const showCareCentreInformation =
      showInstitutionInformation && isCareCentre;

  const [monthlyIncomeInput, setMonthlyIncomeInput] = useState(
      familyOrCaregiverMonthlyIncome?.toString() ?? "",
  );

  // Synchronize income input when application data changes
  useEffect(() => {
    setMonthlyIncomeInput((current) => {
      const currentValue =
          current === "" ? null : Number(current);

      const savedValue =
          familyOrCaregiverMonthlyIncome ?? null;

      return currentValue === savedValue
          ? current
          : savedValue?.toString() ?? "";
    });
  }, [familyOrCaregiverMonthlyIncome]);

  // Update programme-specific declarations
  function updateData(
      changes: Partial<BweApplicationSpecificData>,
  ): void {
    if (disabled) return;

    onChange({
      ...data,
      ...changes,
    });
  }

  // Update children declaration and clear unrelated information
  function updateHasChildren(
      value: boolean,
  ): void {
    if (disabled) return;

    if (value === hasChildren) {
      return;
    }

    if (value) {
      setMonthlyIncomeInput("");

      updateData({
        hasChildren: true,
        livesWithFamilyOrCaregiver: null,
        dependsOnFamilyOrCaregiver: null,
        familyOrCaregiverMonthlyIncome: null,
        familyOrCaregiverHouseholdSize: null,
      });

      return;
    }

    updateData({
      hasChildren: false,
    });
  }

  // Update family or caregiver co-residence
  function updateLivesWithFamilyOrCaregiver(
      value: boolean,
  ): void {
    if (disabled || !hasNoChildren) {
      return;
    }

    const hasSupport = value || dependsOnFamilyOrCaregiver === true;

    if (!hasSupport) {
      setMonthlyIncomeInput("");
    }

    updateData({
      livesWithFamilyOrCaregiver: value,

      ...(!hasSupport
          ? {
            familyOrCaregiverMonthlyIncome: null,
            familyOrCaregiverHouseholdSize: null,
          }
          : {}),
    });
  }

  // Update family or caregiver dependency
  function updateDependsOnFamilyOrCaregiver(
      value: boolean,
  ): void {
    if (disabled || !hasNoChildren) {
      return;
    }

    const hasSupport = livesWithFamilyOrCaregiver === true || value;

    if (!hasSupport) {
      setMonthlyIncomeInput("");
    }

    updateData({
      dependsOnFamilyOrCaregiver: value,

      ...(!hasSupport
          ? {
            familyOrCaregiverMonthlyIncome: null,
            familyOrCaregiverHouseholdSize: null,
          }
          : {}),
    });
  }

  // Update supporting household monthly income
  function updateFamilyOrCaregiverMonthlyIncome(
      value: string,
  ): void {
    if (
        disabled ||
        !showSupportingHouseholdInformation
    ) {
      return;
    }

    if (!/^\d*(?:\.\d{0,2})?$/.test(value)) {
      return;
    }

    if (value === ".") {
      return;
    }

    if (value === "") {
      setMonthlyIncomeInput("");

      updateData({
        familyOrCaregiverMonthlyIncome: null,
      });

      return;
    }

    const income = Number(value);

    if (
        !Number.isFinite(income) ||
        income < 0 ||
        income > Number.MAX_SAFE_INTEGER / 100
    ) {
      return;
    }

    setMonthlyIncomeInput(value);

    updateData({
      familyOrCaregiverMonthlyIncome: income,
    });
  }

  // Update supporting household size
  function updateFamilyOrCaregiverHouseholdSize(
      value: string,
  ): void {
    if (
        disabled ||
        !showSupportingHouseholdInformation
    ) {
      return;
    }

    if (!/^\d*$/.test(value)) {
      return;
    }

    if (value === "") {
      updateData({
        familyOrCaregiverHouseholdSize: null,
      });

      return;
    }

    const householdSize = Number(value);

    if (
        !Number.isSafeInteger(householdSize) ||
        householdSize < 1
    ) {
      return;
    }

    updateData({
      familyOrCaregiverHouseholdSize: householdSize,
    });
  }

  // Update institutional residence declaration
  function updateIsInInstitution(
      value: boolean,
  ): void {
    if (disabled) return;

    if (value === isInInstitution) {
      return;
    }

    if (!value) {
      updateData({
        isInInstitution: false,
        institutionType: null,
        careCentreReceivesRationGrant: null,
        careCentreProvidesFreeServices: null,
      });

      return;
    }

    updateData({
      isInInstitution: true,
    });
  }

  // Update institution type and clear unrelated care centre information
  function updateInstitutionType(
      value: string,
  ): void {
    if (
        disabled ||
        !showInstitutionInformation
    ) {
      return;
    }

    const selectedInstitution = INSTITUTION_TYPES.find(
        (option) => option.value === value,
    );

    if (!selectedInstitution) {
      return;
    }

    const nextInstitutionType: BweInstitutionType =
        selectedInstitution.value;

    if (nextInstitutionType === institutionType) {
      return;
    }

    updateData({
      institutionType: nextInstitutionType,
      careCentreReceivesRationGrant: null,
      careCentreProvidesFreeServices: null,
    });
  }

  // Update care centre ration grant declaration
  function updateCareCentreReceivesRationGrant(
      value: boolean,
  ): void {
    if (
        disabled ||
        !showCareCentreInformation
    ) {
      return;
    }

    updateData({
      careCentreReceivesRationGrant: value,
    });
  }

  // Update care centre free services declaration
  function updateCareCentreProvidesFreeServices(
      value: boolean,
  ): void {
    if (
        disabled ||
        !showCareCentreInformation
    ) {
      return;
    }

    updateData({
      careCentreProvidesFreeServices: value,
    });
  }

  // Update income declaration details
  function updateIncomeDeclarationDetails(
      value: string,
  ): void {
    if (disabled) return;

    updateData({
      incomeDeclarationDetails: value || null,
    });
  }

  // Update special consideration request
  function updateSpecialConsiderationRequested(
      value: boolean,
  ): void {
    if (disabled) return;

    updateData({
      specialConsiderationRequested: value,

      ...(!value
          ? {
            specialConsiderationReason: null,
          }
          : {}),
    });
  }

  // Update special consideration reason
  function updateSpecialConsiderationReason(
      value: string,
  ): void {
    if (
        disabled ||
        specialConsiderationRequested !== true
    ) {
      return;
    }

    updateData({
      specialConsiderationReason: value || null,
    });
  }

  return (
      <View className="gap-4">
        <Text className="text-sm text-muted-foreground">
          {t("applications.jkm.programs.bwe.description")}
        </Text>

        {/* Family and caregiver support */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bwe.sections.familySupport")}
          </Text>

          <BooleanField
              label={t("applications.jkm.programs.bwe.fields.hasChildren")}
              value={hasChildren}
              onChange={updateHasChildren}
              yesLabel={t("common.yes")}
              noLabel={t("common.no")}
              disabled={disabled}
          />

          <Text className="text-sm text-muted-foreground">
            {t("applications.jkm.programs.bwe.messages.childrenDeclarationHelper")}
          </Text>

          {hasNoChildren && (
              <>
                <BooleanField
                    label={t("applications.jkm.programs.bwe.fields.livesWithFamilyOrCaregiver")}
                    value={livesWithFamilyOrCaregiver}
                    onChange={updateLivesWithFamilyOrCaregiver}
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                <BooleanField
                    label={t("applications.jkm.programs.bwe.fields.dependsOnFamilyOrCaregiver")}
                    value={dependsOnFamilyOrCaregiver}
                    onChange={updateDependsOnFamilyOrCaregiver}
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bwe.messages.familySupportHelper")}
                </Text>
              </>
          )}

          {showSupportingHouseholdInformation && (
              <>
                <Text className="text-sm font-semibold text-foreground">
                  {t("applications.jkm.programs.bwe.sections.supportingHousehold")}
                </Text>

                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bwe.messages.supportingHouseholdHelper")}
                </Text>

                <Input
                    label={t("applications.jkm.programs.bwe.fields.familyOrCaregiverMonthlyIncome")}
                    value={monthlyIncomeInput}
                    onChangeText={updateFamilyOrCaregiverMonthlyIncome}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    required
                    editable={!disabled}
                />

                <Input
                    label={t("applications.jkm.programs.bwe.fields.familyOrCaregiverHouseholdSize")}
                    value={familyOrCaregiverHouseholdSize?.toString() ?? ""}
                    onChangeText={updateFamilyOrCaregiverHouseholdSize}
                    placeholder="1"
                    keyboardType="number-pad"
                    required
                    editable={!disabled}
                />
              </>
          )}
        </View>

        <Divider />

        {/* Institutional residence */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bwe.sections.institutionalResidence")}
          </Text>

          <BooleanField
              label={t("applications.jkm.programs.bwe.fields.isInInstitution")}
              value={isInInstitution}
              onChange={updateIsInInstitution}
              yesLabel={t("common.yes")}
              noLabel={t("common.no")}
              disabled={disabled}
          />

          <Text className="text-sm text-muted-foreground">
            {t("applications.jkm.programs.bwe.messages.institutionalResidenceHelper")}
          </Text>

          {showInstitutionInformation && (
              <Select
                  label={t("applications.jkm.programs.bwe.fields.institutionType")}
                  value={institutionType ?? undefined}
                  options={INSTITUTION_TYPES.map(
                      (option) => ({
                        label: t(
                            `applications.jkm.programs.bwe.options.institutionType.${option.labelKey}`,
                        ),
                        value: option.value,
                      }),
                  )}
                  onChange={updateInstitutionType}
                  required
                  disabled={disabled}
              />
          )}

          {showCareCentreInformation && (
              <>
                <BooleanField
                    label={t("applications.jkm.programs.bwe.fields.careCentreReceivesRationGrant")}
                    value={careCentreReceivesRationGrant}
                    onChange={updateCareCentreReceivesRationGrant}
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                <BooleanField
                    label={t("applications.jkm.programs.bwe.fields.careCentreProvidesFreeServices")}
                    value={careCentreProvidesFreeServices}
                    onChange={updateCareCentreProvidesFreeServices}
                    yesLabel={t("common.yes")}
                    noLabel={t("common.no")}
                    disabled={disabled}
                />

                <Text className="text-sm text-muted-foreground">
                  {t("applications.jkm.programs.bwe.messages.careCentreHelper")}
                </Text>
              </>
          )}
        </View>

        <Divider />

        {/* Special consideration */}
        <View className="gap-4">
          <Text className="text-base font-semibold text-foreground">
            {t("applications.jkm.programs.bwe.sections.specialConsideration")}
          </Text>

          <BooleanField
              label={t("applications.jkm.programs.bwe.fields.specialConsiderationRequested")}
              value={specialConsiderationRequested}
              onChange={updateSpecialConsiderationRequested}
              yesLabel={t("common.yes")}
              noLabel={t("common.no")}
              disabled={disabled}
          />

          <Text className="text-sm text-muted-foreground">
            {t("applications.jkm.programs.bwe.messages.specialConsiderationHelper")}
          </Text>

          {specialConsiderationRequested === true && (
              <Input
                  label={t("applications.jkm.programs.bwe.fields.specialConsiderationReason")}
                  value={data.specialConsiderationReason ?? ""}
                  onChangeText={updateSpecialConsiderationReason}
                  placeholder={t("applications.jkm.form.textPlaceholder")}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  maxLength={3000}
                  required
                  editable={!disabled}
              />
          )}
        </View>

        <Divider />

        {/* Optional income declaration */}
        <CollapsibleSection
            title={t("applications.jkm.programs.bwe.sections.incomeDeclaration")}
            description={t("applications.jkm.form.optional")}
            defaultExpanded={false}
        >
          <View className="gap-4">
            <Text className="text-sm text-muted-foreground">
              {t("applications.jkm.programs.bwe.messages.incomeDeclarationHelper")}
            </Text>

            <Input
                label={t("applications.jkm.programs.bwe.fields.incomeDeclarationDetails")}
                value={data.incomeDeclarationDetails ?? ""}
                onChangeText={updateIncomeDeclarationDetails}
                placeholder={t("applications.jkm.form.textPlaceholder")}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                maxLength={3000}
                editable={!disabled}
            />
          </View>
        </CollapsibleSection>
      </View>
  );
}
