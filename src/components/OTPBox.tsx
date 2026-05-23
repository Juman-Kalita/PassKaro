import { Text, View } from "react-native";

export function OTPDisplay({ code, label = "OTP" }: { code?: string | null; label?: string }) {
  const digits = (code ?? "------").padEnd(6, "•").slice(0, 6).split("");
  return (
    <View>
      <Text className="text-ink-400 text-xs font-semibold tracking-widest uppercase mb-2">
        {label}
      </Text>
      <View className="flex-row gap-2">
        {digits.map((d, i) => (
          <View
            key={i}
            className="flex-1 aspect-square items-center justify-center bg-ink-900 rounded-2xl"
            style={{
              shadowColor: "#2755F4",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.25,
              shadowRadius: 14,
              elevation: 4,
            }}
          >
            <Text className="text-white text-2xl font-bold">{d}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
