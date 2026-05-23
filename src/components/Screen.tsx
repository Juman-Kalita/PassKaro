import { ReactNode } from "react";
import { ScrollView, View, ViewStyle, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

interface Props {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  className?: string;
  contentContainerStyle?: ViewStyle;
  refreshing?: boolean;
  onRefresh?: () => void;
  background?: "default" | "dark";
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  className,
  contentContainerStyle,
  refreshing,
  onRefresh,
  background = "default",
}: Props) {
  const bg = background === "dark" ? "bg-ink-900" : "bg-ink-50";
  const padCls = padded ? "px-5 pb-12" : "";

  if (scroll) {
    return (
      <SafeAreaView edges={["top"]} className={`flex-1 ${bg}`}>
        <StatusBar style={background === "dark" ? "light" : "dark"} />
        <ScrollView
          className={`flex-1 ${className ?? ""}`}
          contentContainerStyle={{ paddingTop: 8, ...contentContainerStyle }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined
          }
        >
          <View className={padCls}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} className={`flex-1 ${bg}`}>
      <StatusBar style={background === "dark" ? "light" : "dark"} />
      <View className={`flex-1 ${padCls} ${className ?? ""}`}>{children}</View>
    </SafeAreaView>
  );
}
