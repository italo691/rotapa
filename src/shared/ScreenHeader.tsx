import { Image, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Smartphone, Waves, Sun, Mountain } from "lucide-react-native";
import { BrandLogo } from "./BrandLogo";
import { useAppStore } from "@/store/useAppStore";
export function Avatar({ size = 44 }: { size?: number }) {
  const avatar = useAppStore((s) => s.data.guide.avatar);
  if (!avatar)
    return (
      <Image
        accessibilityLabel="Avatar ilustrativo do guia"
        source={require("../../assets/illustrations/avatar.png")}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  const Icon = avatar === "sun" ? Sun : avatar === "trail" ? Mountain : Waves;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: "#B4EEEA",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={size * 0.55} color="#123BC5" />
    </View>
  );
}
export function ScreenHeader() {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
      }}
    >
      <BrandLogo compact />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir meu perfil"
        onPress={() => router.push("/profile")}
        style={{
          minWidth: 56,
          minHeight: 56,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 28,
        }}
      >
        <Avatar />
      </Pressable>
    </View>
  );
}
export function LocalStatus() {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        padding: 12,
      }}
    >
      <Smartphone size={18} color="#123BC5" />
      <Text style={{ color: "#172554", fontSize: 14 }}>
        Dados salvos no aparelho
      </Text>
    </View>
  );
}
