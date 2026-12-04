import { paymentLabel, receivedCents } from "@/domain/payments";
import { ReservationActions } from "@/shared/ReservationActions";
import { useEffect, useState } from "react";
import { FlatList, View, Text } from "react-native";
import { router } from "expo-router";
import { useAppStore } from "@/store/useAppStore";
import { filterBookings, type BookingFilter } from "@/domain/booking-list";
import { Body, Button, Card, Field, Heading, Segmented } from "@/shared/ui";
import { ScreenHeader } from "@/shared/ScreenHeader";
import { TourCover } from "@/shared/TourCover";
import { RiverScene } from "@/shared/RiverScene";
import { dateTime, money } from "@/shared/format";
export default function BookingsScreen() {
  const { bookings, vouchers, catalog } = useAppStore((s) => s.data);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<BookingFilter>("all");
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const found = filterBookings(bookings, vouchers, search, filter, now);
  return (
    <FlatList
      className="flex-1 bg-white"
      data={found}
      keyExtractor={(b) => b.id}
      contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      ItemSeparatorComponent={() => <View style={{ height: 18 }} />}
      ListHeaderComponent={
        <View style={{ gap: 18, marginBottom: 20 }}>
          <ScreenHeader />
          <RiverScene compact />
          <Heading>Minhas reservas</Heading>
          <Body>Canceladas ficam somente no filtro Canceladas. Para removê-las definitivamente, use Cancelar e excluir ou Excluir reserva do aparelho.</Body>
          <Field
            label="Buscar por responsável ou passeio"
            value={search}
            onChangeText={setSearch}
          />
          <Segmented
            options={[
              { value: "all", label: "Não canceladas" },
              { value: "upcoming", label: "Próximas" },
              { value: "past", label: "Passadas" },
              { value: "cancelled", label: "Canceladas" },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <Body>{found.length} reserva(s) encontrada(s)</Body>
        </View>
      }
      ListEmptyComponent={
        <Card title="Nenhuma reserva encontrada">
          <Body>
            Revise a busca ou o filtro. Você também pode criar um novo pacote.
          </Body>
          <Button
            title="Criar pacote"
            onPress={() => router.navigate("/(tabs)/create-combo")}
          />
        </Card>
      }
      renderItem={({ item: b }) => {
        const cancelled =
          b.status === "cancelled" ||
          vouchers.some(
            (v) => v.bookingId === b.id && v.status === "cancelled",
          );
        return (
          <View
            style={{
              borderWidth: 1,
              borderColor: "#D2D8E2",
              borderRadius: 16,
              padding: 12,
              gap: 12,
            }}
          >
            <TourCover uri={catalog?.find(t => t.id === b.contractedPackage.trail.id)?.coverPhoto} name={b.contractedPackage.trail.name} />
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text
                  style={{ fontSize: 18, fontWeight: "800", color: "black" }}
                >
                  {b.contractedPackage.trail.name}
                </Text>
                <Text style={{ fontSize: 14, color: "black" }}>
                  {dateTime(b.startsAt)}
                </Text>
                <Text style={{ fontSize: 14, color: "black" }}>
                  {b.guests.length} pessoas • {b.contactName}
                </Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text
                style={{
                  fontWeight: "700",
                  fontSize: 13,
                  color: cancelled ? "#9F2534" : "#166534",
                  backgroundColor: cancelled ? "#FFF0EF" : "#DEF7E3",
                  borderRadius: 9,
                  padding: 8,
                }}
              >
                {cancelled
                  ? "Voucher cancelado"
                  : b.status === "completed"
                    ? "Concluída"
                    : "Confirmada"}
              </Text>
              <Text style={{ fontSize: 17, fontWeight: "800", color: "black" }}>
                {money(b.pricing.totalCents)}
              </Text>
            </View>
            <Button
              title="Ver ficha"
              onPress={() =>
                router.push({
                  pathname: "/reservation/[id]",
                  params: { id: b.id },
                })
              }
            />
            <View style={{backgroundColor: receivedCents(b) === b.pricing.totalCents ? "#DEF7E3" : "#FFF3DF", padding:10, borderRadius:10}}><Body>{paymentLabel(b)} • Recebido: {money(receivedCents(b))} de {money(b.pricing.totalCents)}</Body></View>
            <ReservationActions booking={b} voucher={vouchers.find(v => v.bookingId === b.id)} />
          </View>
        );
      }}
    />
  );
}
