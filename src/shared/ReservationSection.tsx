import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";
import { useProfileStore } from "@/store/useProfileStore";
import { palette } from "./ui";

export function ReservationSection({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  const contrast = useProfileStore(s => s.data.highContrast);
  const large = useProfileStore(s => s.data.largeText);
  return <View style={{borderRadius: 16, borderWidth: contrast ? 2 : 1.2, borderColor: contrast ? "black" : palette.line, backgroundColor: "white", overflow: "hidden"}}>
    <View style={{flexDirection: "row", alignItems: "center", gap: 9, padding: 12, backgroundColor: palette.aqua, borderBottomWidth: 1, borderBottomColor: palette.line}}>
      <Icon size={23} color={contrast ? "black" : palette.blue}/>
      <Text accessibilityRole="header" style={{flex: 1, fontSize: large ? 22 : 18, fontWeight: "800", color: palette.ink}}>{title}</Text>
    </View>
    <View style={{padding: 12, gap: 10}}>{children}</View>
  </View>;
}
