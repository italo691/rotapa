import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { partnersOf } from "@/domain/partner-catalog";
import { useAppStore } from "@/store/useAppStore";
import type { PartnerRestaurant } from "@/domain/models";
import {
  Body,
  Button,
  Heading,
  Notice,
  Screen,
  Segmented,
  palette,
} from "@/shared/ui";
import { ScreenHeader } from "@/shared/ScreenHeader";
import { FoodArt, RiverScene } from "@/shared/RiverScene";
import { money } from "@/shared/format";
type Filter = "all" | PartnerRestaurant["area"];
const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "centro", label: "Centro" },
  { value: "ilha", label: "Ilha" },
  { value: "btn", label: "BTN" },
];
export default function PartnersScreen() {
  const restaurants = partnersOf(useAppStore(state => state.data));
  const [filter, setFilter] = useState<Filter>("all");
  const found = restaurants.filter(
    (r) => filter === "all" || r.area === filter,
  );
  return (
    <Screen header={false}>
      <ScreenHeader />
      <RiverScene compact />
      <Heading>Restaurantes parceiros</Heading>
      <Body>Benefícios para seu grupo e para você.</Body>
      <Notice>Cadastre e mantenha parceiros e cardápios neste aparelho. Os parceiros iniciais são exemplos fictícios.</Notice>
      <Button title="Adicionar parceiro" onPress={() => router.push("/partner-editor")} />
      <Segmented options={filters} value={filter} onChange={setFilter} />
      {!found.length ? <Notice>Nenhum parceiro neste filtro. Adicione um restaurante para começar.</Notice> : null}
      {found.map((r) => (
        <View
          key={r.id}
          style={{
            borderWidth: 1,
            borderColor: palette.line,
            borderRadius: 16,
            padding: 12,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", gap: 12 }}>
            <FoodArt size={84} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: "black" }}>
                {r.name}
              </Text>
              <Text style={{ fontSize: 14, color: palette.muted }}>
                {r.neighborhood}
              </Text>
              <Text style={{ fontSize: 14, color: "black" }}>
                Menu a partir de{" "}
                {money(Math.min(...r.menus.map((m) => m.pricePerPersonCents)))}
              </Text>
            </View>
          </View>
          <View
            style={{
              backgroundColor: palette.aqua,
              padding: 10,
              borderRadius: 10,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                lineHeight: 21,
                fontWeight: "700",
                color: "black",
              }}
            >
              Cliente: {r.clientBenefit.label}
            </Text>
          </View>
          <View
            style={{
              borderColor: palette.blue,
              borderWidth: 1,
              padding: 10,
              borderRadius: 10,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                lineHeight: 21,
                fontWeight: "600",
                color: "black",
              }}
            >
              Guia: {r.guideBenefit.label}
            </Text>
          </View>
          <Button
            title="Ver detalhes"
            onPress={() =>
              router.push({ pathname: "/partner/[id]", params: { id: r.id } })
            }
          />
        </View>
      ))}
    </Screen>
  );
}
