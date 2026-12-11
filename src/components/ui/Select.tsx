import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Check, ChevronDown, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";

export type SelectOption = {
  label: string;
  value: string;
};

type SelectProps = {
  label?: string;
  value?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  title?: string;
  presentation?: "modal" | "inline";
};

export default function Select({
    label,
    value,
    options,
    onChange,
    placeholder,
    error,
    helperText,
    required = false,
    disabled = false,
    title,
    presentation = "modal"
}: SelectProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  const selectedOption = options.find(
      (option) => option.value === value
  );

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    setVisible(false);
  };

  const displayPlaceholder = placeholder ?? t("common.selectOption");

  const renderOptions = () => (
      options.map((option) => {
        const selected = option.value === value;

        return (
            <Pressable
                key={option.value}
                onPress={() => handleSelect(option.value)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{
                  selected,
                  disabled,
                }}
                className={`
                min-h-14
                flex-row
                items-center
                justify-between
                rounded-lg
                px-3
                py-4
                ${selected ? "bg-info-background" : "bg-background"}
              `}
            >
              <Text
                  className={`flex-1 pr-4 text-base ${
                      selected
                          ? "font-semibold text-primary"
                          : "text-foreground"
                  }`}
              >
                {option.label}
              </Text>

              {selected && (
                  <Check size={20} color="#0352CE" />
              )}
            </Pressable>
        );
      })
  );

  return (
      <View>
        {label && (
            <Text className="mb-2 text-sm font-medium text-foreground">
              {label}

              {required && (
                  <Text className="text-accent-red">
                    {" *"}
                  </Text>
              )}
            </Text>
        )}

        <Pressable
            disabled={disabled}
            onPress={() => setVisible(previous => !previous)}
            accessibilityRole="button"
            accessibilityLabel={label ?? displayPlaceholder}
            accessibilityValue={{
              text: selectedOption?.label ?? displayPlaceholder
            }}
            accessibilityState={{ disabled, expanded: visible }}
            className={`
              min-h-12
              flex-row
              items-center
              justify-between
              gap-3
              rounded-xl
              border
              px-4
              py-3
              ${error ? "border-accent-red" : "border-border"}
              ${disabled ? "bg-secondary" : "bg-background"}
            `}
        >
          <Text
              className={`flex-1 text-base ${
                  selectedOption && !disabled
                      ? "text-foreground"
                      : "text-muted-foreground"
              }`}
          >
            {selectedOption?.label ?? displayPlaceholder}
          </Text>

          <View className="shrink-0">
            <ChevronDown size={20} color="#626775" />
          </View>
        </Pressable>

        {error ? (
            <Text
                accessibilityRole="alert"
                className="mt-2 text-sm text-accent-red"
            >
              {error}
            </Text>
        ) : helperText ? (
            <Text className="mt-2 text-sm text-muted-foreground">
              {helperText}
            </Text>
        ) : null}

        {presentation === "inline" && visible && (
            <View className="mt-2 overflow-hidden rounded-xl border border-border bg-background">
              <ScrollView
                  style={{ maxHeight: 200 }}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
              >
                {renderOptions()}
              </ScrollView>
            </View>
        )}

        <Modal
          visible={presentation === "modal" && visible}
          transparent
          animationType="fade"
          onRequestClose={() => setVisible(false)}
        >
          <View className="flex-1 justify-end bg-black/40">
            <Pressable
              className="flex-1"
              onPress={() => setVisible(false)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("common.close")}
            />
              <View className="max-h-[85%] rounded-t-3xl bg-background px-5 pb-8 pt-3">
                <View className="mb-4 h-1 w-10 self-center rounded-full bg-border" />
                <View className="mb-4 flex-row items-center justify-between">
                  <Text className="flex-1 pr-4 text-lg font-semibold text-foreground">
                    {title ?? label ?? t("common.selectOption")}
                  </Text>

                  <Pressable
                    onPress={() => setVisible(false)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.close")}
                  >
                    <X size={22} color="#626775" />
                  </Pressable>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {renderOptions()}
                </ScrollView>
              </View>
          </View>
        </Modal>
      </View>
  );
}
