import { Image, Text, View } from "react-native";

export function Logo({
  height = 54,
  color = "#0B1220",
}: {
  height?: number;
  color?: string;
}) {
  return (
    <View
      className="flex-row items-center"
      style={{ gap: 2, marginLeft: -6 }}
    >
      <Image
        source={require("../../assets/logo.png")}
        style={{ height, width: height, resizeMode: "contain" }}
      />
      <Text
        style={{
          color,
          fontSize: height * 0.45,
          letterSpacing: -0.6,
          fontWeight: "800",
        }}
      >
        PassKaro
      </Text>
    </View>
  );
}
