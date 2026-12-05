import { Pressable, TextInput, View } from "react-native";
import { Search, X } from "lucide-react-native";

export type SearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  clearLabel: string;
  disabled?: boolean;
  className?: string;
};

export default function SearchBar({
    value,
    onChangeText,
    placeholder,
    clearLabel,
    disabled = false,
    className = ""
}: SearchBarProps) {
  return (
      <View
        className={`
          min-h-12
          w-full
          flex-row
          items-center
          rounded-xl
          border
          border-border
          px-4
          ${disabled ? "bg-muted opacity-60" : "bg-background"}
          ${className}
        `}
      >
        <Search
          size={20}
          color="#626775"
          strokeWidth={2}
        />

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#626775"
          accessibilityLabel={placeholder}
          editable={!disabled}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          className="ml-3 flex-1 py-3 text-base text-foreground"
        />

        {value.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={clearLabel}
              accessibilityState={{ disabled }}
              onPress={() => onChangeText("")}
              disabled={disabled}
              hitSlop={8}
              className="ml-2 h-8 w-8 items-center justify-center"
            >
              <X size={18} color="#626775" strokeWidth={2} />
            </Pressable>
        )}
      </View>
  );
}
