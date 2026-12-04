import { Image, View } from "react-native";
export function RiverScene({ compact = false }: { compact?: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: "100%",
        height: compact ? 82 : 128,
        overflow: "hidden",
        borderRadius: compact ? 12 : 16,
        backgroundColor: "#DDF4FC",
      }}
    >
      <Image
        source={require("../../assets/illustrations/river.png")}
        resizeMode="cover"
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}
export function TourArt({ id, size = 78 }: { id: string; size?: number }) {
  return (
    <Image
      accessible={false}
      source={
        id === "umbuzeiro"
          ? require("../../assets/illustrations/trail.png")
          : require("../../assets/illustrations/river.png")
      }
      resizeMode="cover"
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        backgroundColor: "#E5F7FA",
      }}
    />
  );
}
export function FoodArt({ size = 84 }: { size?: number }) {
  return (
    <Image
      accessible={false}
      source={require("../../assets/illustrations/food.png")}
      style={{ width: size, height: size, borderRadius: 12 }}
    />
  );
}
