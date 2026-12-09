import { type TextInputProps, View, Text, TextInput, Pressable } from "react-native";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react-native/icons";

export type InputProps = TextInputProps & {
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
};

export default function Input({
    label,
    helperText,
    error,
    required = false,
    secureTextEntry = false,
    editable = true,
    className = "",
    ...props
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = secureTextEntry;
  const isDisabled = !editable;

  return (
      <View className="w-full">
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

        <View
            className={`
              min-h-12
              flex-row
              items-center
              rounded-xl
              border
              px-4
              ${isDisabled ? "bg-secondary" : "bg-background"}
              ${error ? "border-accent-red" : "border-border"}
            `}
        >
          <TextInput
              {...props}
              editable={editable}
              secureTextEntry={
                isPassword && !showPassword
              }
              placeholderTextColor="#626775"
              accessibilityLabel={
                props.accessibilityLabel ?? label
              }
              className={`
                flex-1
                min-w-0
                py-3
                text-base
                ${isDisabled ? "text-muted-foreground" : "text-foreground"}
                ${className}
              `}
          />

          {isPassword && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                hitSlop={8}
                onPress={() =>
                  setShowPassword((prev) => !prev)
                }
                className="ml-3 p-1"
              >
                {showPassword ? (
                    <EyeOff
                      size={22}
                      color="#626775"
                    />
                ) : (
                    <Eye
                      size={22}
                      color="#626775"
                    />
                )}
              </Pressable>
          )}
        </View>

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
      </View>
  );
}
