import { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "trust" | "dark";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, { bg: string; text: string; border?: string }> = {
  primary: { bg: "bg-brand-500", text: "text-white" },
  trust: { bg: "bg-trust-500", text: "text-white" },
  secondary: { bg: "bg-white", text: "text-ink-900", border: "border border-ink-100" },
  ghost: { bg: "bg-transparent", text: "text-brand-600" },
  danger: { bg: "bg-danger-500", text: "text-white" },
  dark: { bg: "bg-ink-900", text: "text-white" },
};

const sizes: Record<Size, { wrap: string; text: string }> = {
  sm: { wrap: "px-4 py-2 rounded-xl", text: "text-sm font-semibold" },
  md: { wrap: "px-5 py-3.5 rounded-2xl", text: "text-base font-semibold" },
  lg: { wrap: "px-6 py-4 rounded-2xl", text: "text-base font-bold" },
};

interface Props {
  onPress?: () => void;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  full?: boolean;
  icon?: ReactNode;
  className?: string;
}

export function Button({
  onPress,
  children,
  variant = "primary",
  size = "md",
  loading,
  disabled,
  full = true,
  icon,
  className,
}: Props) {
  const v = variants[variant];
  const s = sizes[size];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`${v.bg} ${v.border ?? ""} ${s.wrap} ${full ? "self-stretch" : "self-start"} ${
        isDisabled ? "opacity-60" : "active:opacity-80"
      } ${className ?? ""}`}
      style={
        variant === "primary" || variant === "dark" || variant === "trust" || variant === "danger"
          ? {
              shadowColor: "#0B1220",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.18,
              shadowRadius: 14,
              elevation: 5,
            }
          : undefined
      }
    >
      <View className="flex-row items-center justify-center gap-2">
        {loading ? (
          <ActivityIndicator color={variant === "secondary" || variant === "ghost" ? "#2755F4" : "#fff"} />
        ) : (
          <>
            {icon}
            <Text className={`${v.text} ${s.text} tracking-tight`}>{children}</Text>
          </>
        )}
      </View>
    </Pressable>
  );
}
