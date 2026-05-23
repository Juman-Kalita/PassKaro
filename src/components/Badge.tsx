import { Text, View } from "react-native";

type Tone = "neutral" | "brand" | "trust" | "warn" | "danger" | "dark";

const tones: Record<Tone, { bg: string; text: string }> = {
  neutral: { bg: "bg-ink-100", text: "text-ink-700" },
  brand: { bg: "bg-brand-50", text: "text-brand-700" },
  trust: { bg: "bg-trust-100", text: "text-trust-700" },
  warn: { bg: "bg-amber-100", text: "text-amber-700" },
  danger: { bg: "bg-red-100", text: "text-red-700" },
  dark: { bg: "bg-ink-900", text: "text-white" },
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const t = tones[tone];
  return (
    <View className={`${t.bg} px-2.5 py-1 rounded-full self-start ${className ?? ""}`}>
      <Text className={`${t.text} text-xs font-semibold`}>{children}</Text>
    </View>
  );
}
