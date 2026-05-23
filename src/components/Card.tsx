import { ReactNode } from "react";
import { Pressable, View, ViewProps } from "react-native";

interface Props extends ViewProps {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
  tone?: "white" | "tinted" | "dark" | "glass";
  padding?: "none" | "sm" | "md" | "lg";
}

const tones: Record<NonNullable<Props["tone"]>, string> = {
  white: "bg-white",
  tinted: "bg-brand-50",
  dark: "bg-ink-900",
  glass: "bg-white/70",
};
const paddings: Record<NonNullable<Props["padding"]>, string> = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-5",
};

export function Card({
  children,
  onPress,
  className,
  tone = "white",
  padding = "md",
  ...rest
}: Props) {
  const Wrap: any = onPress ? Pressable : View;
  return (
    <Wrap
      onPress={onPress}
      className={`rounded-3xl ${tones[tone]} ${paddings[padding]} ${
        onPress ? "active:opacity-80" : ""
      } ${className ?? ""}`}
      style={{
        shadowColor: "#0B1220",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: tone === "dark" ? 0.25 : 0.05,
        shadowRadius: 18,
        elevation: 3,
      }}
      {...rest}
    >
      {children}
    </Wrap>
  );
}
