import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import {
  CalendarDays,
  Plus,
  Users,
  Star,
  BadgeCheck,
  Clock,
  Wallet,
} from "lucide-react-native";
import { Body, Button, Heading, Screen, palette } from "@/shared/ui";
import { ScreenHeader, LocalStatus } from "@/shared/ScreenHeader";
import { RiverScene } from "@/shared/RiverScene";
import { dateTime, dayKey } from "@/shared/format";
import { useAppStore } from "@/store/useAppStore";
export default function HomeScreen() {
  const { data } = useAppStore();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const next = data.bookings
    .filter(
      (b) =>
        b.status === "confirmed" &&
        Date.parse(b.startsAt) >= now.getTime() &&
        dayKey(b.startsAt) === dayKey(now) &&
        !data.vouchers.some(
          (v) => v.bookingId === b.id && v.status === "cancelled",
        ),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const voucher = next
    ? data.vouchers.find((v) => v.bookingId === next.id)
    : undefined;
  const pending = data.bookings
    .filter(
      (b) =>
        b.status !== "cancelled" &&
        data.vouchers.some(
          (v) => v.bookingId === b.id && v.status === "issued",
        ),
    )
    .reduce((n, b) => n + b.loyaltyPointsPending, 0);
  return (
    <Screen header={false}>
      <ScreenHeader />
      <View style={{ gap: 5 }}>
        <Heading>Olá, {data.guide.name}</Heading>
        <Body>Seu dia em Paulo Afonso</Body>
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            padding: 10,
            borderRadius: 12,
            backgroundColor: palette.aqua,
          }}
        >
          <BadgeCheck size={22} color="#174936" />
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: "black",
              flexShrink: 1,
            }}
          >
            Guia {data.guide.active ? "ativo" : "inativo"}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            padding: 10,
            borderRadius: 12,
            backgroundColor: "#E5F2FC",
          }}
        >
          <Star size={22} color={palette.blue} />
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: "black",
              flexShrink: 1,
            }}
          >
            {pending} pontos pendentes
          </Text>
        </View>
      </View>
      <RiverScene />
      <View
        style={{
          borderWidth: 1.5,
          borderColor: palette.blue,
          borderRadius: 16,
          padding: 15,
          gap: 10,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "700", color: "black" }}>
          Próximo passeio
        </Text>
        {next ? (
          <>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "800",
                color: "black",
                letterSpacing: -0.5,
              }}
            >
              {next.contractedPackage.trail.name}
            </Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <CalendarDays color="black" size={20} />
              <Text style={{ color: "black", fontSize: 15, flexShrink: 1 }}>
                {dateTime(next.startsAt)} • {next.guests.length} pessoas
              </Text>
            </View>
            <View
              style={{
                alignSelf: "flex-start",
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: "#DDF8DF",
              }}
            >
              <Text
                style={{ color: "#14532D", fontWeight: "700", fontSize: 14 }}
              >
                {voucher && Date.parse(voucher.validUntil) > now.getTime()
                  ? "✓ Voucher emitido localmente"
                  : "Voucher indisponível"}
              </Text>
            </View>
            <Button
              title="Ver ficha"
              onPress={() =>
                router.push({
                  pathname: "/reservation/[id]",
                  params: { id: next.id },
                })
              }
            />
          </>
        ) : (
          <>
            <Body>Nenhum passeio para o restante de hoje.</Body>
            <Button
              title="Consultar reservas"
              variant="outline"
              onPress={() => router.navigate("/(tabs)/bookings")}
            />
          </>
        )}
      </View>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 22, fontWeight: "800", color: "black" }}
      >
        Ações rápidas
      </Text>
      <Button
        title="Criar pacote"
        icon={Plus}
        onPress={() => router.navigate("/(tabs)/create-combo")}
      />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button
            compact
            title="Minhas reservas"
            icon={CalendarDays}
            variant="outline"
            onPress={() => router.navigate("/(tabs)/bookings")}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            compact
            title="Parceiros"
            icon={Users}
            variant="outline"
            onPress={() => router.navigate("/(tabs)/partners")}
          />
        </View>
      </View>
      <LocalStatus />
      <View
        style={{
          flexDirection: "row",
          gap: 10,
          borderTopWidth: 1,
          borderColor: palette.line,
          paddingTop: 12,
        }}
      >
        {[
          { title: "Agenda", path: "/agenda", Icon: Clock },
          { title: "Financeiro", path: "/finance", Icon: Wallet },
        ].map((item) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() =>
              item.path === "/agenda"
                ? router.push("/agenda")
                : router.push("/finance")
            }
            style={{
              flex: 1,
              minHeight: 48,
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              gap: 7,
            }}
          >
            <item.Icon size={20} color={palette.blue} />
            <Text
              style={{ fontSize: 15, fontWeight: "700", color: palette.blue }}
            >
              {item.title}
            </Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
