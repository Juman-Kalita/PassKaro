import { ReactNode } from "react";
import { Text, TextInput, TextInputProps, View } from "react-native";

interface Props extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
}

export function Input({ label, hint, error, icon, ...rest }: Props) {
  return (
    <View className="mb-4">
      {label ? (
        <Text className="text-ink-700 text-sm font-semibold mb-1.5">{label}</Text>
      ) : null}
      <View
        className={`flex-row items-center bg-white rounded-2xl border ${
          error ? "border-danger-400" : "border-ink-100"
        } px-4`}
        style={{
          shadowColor: "#0B1220",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 1,
        }}
      >
        {icon ? <View className="mr-2">{icon}</View> : null}
        <TextInput
          placeholderTextColor="#9AA4BD"
          className="flex-1 py-3.5 text-ink-900 text-base"
          {...rest}
        />
      </View>
      {error ? (
        <Text className="text-danger-500 text-xs mt-1">{error}</Text>
      ) : hint ? (
        <Text className="text-ink-400 text-xs mt-1">{hint}</Text>
      ) : null}
    </View>
  );
}
