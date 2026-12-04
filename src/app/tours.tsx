import { notify } from "@/shared/notify";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { durationLabel } from "@/domain/duration";
import { Plus, Pencil, Archive, Search } from "lucide-react-native";
import { catalogOf } from "@/domain/catalog";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import {
  Body,
  Button,
  Heading,
  Notice,
  Screen,
  Segmented,
  palette,
} from "@/shared/ui";
import { TourCover } from "@/shared/TourCover";
import { money } from "@/shared/format";
export default function ToursScreen() {
  const { data, archiveTrail } = useAppStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"active" | "archived">("active");
  const [busy, setBusy] = useState(false);
  const archived = filter === "archived";
  const found = catalogOf(data).filter(
    (t) =>
      !!t.archived === archived &&
      t.name
        .toLocaleLowerCase("pt-BR")
        .includes(search.trim().toLocaleLowerCase("pt-BR")),
  );
  async function toggle(id: string) {
    if (busy) return;
    setBusy(true);
    try {
      await archiveTrail(id, !archived);
    } catch (e) {
      notify("Não foi possível salvar", errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Heading>Meus passeios</Heading>
      <Body>Catálogo de passeios gerenciado por você.</Body>
      <Button
        title="Adicionar passeio"
        icon={Plus}
        onPress={() => router.push("/tour-editor")}
      />
      <View style={{flexDirection:"row",alignItems:"center",borderWidth:1.2,borderColor:"#A2A9B1",borderRadius:10,paddingHorizontal:12,gap:8}}><Search color="#333" size={24}/><TextInput accessibilityLabel="Buscar passeio" placeholder="Buscar passeio" placeholderTextColor="#545454" value={search} onChangeText={setSearch} style={{flex:1,minWidth:0,minHeight:48,fontSize:18,color:"black",padding:9}}/></View>
      <Segmented appearance="filter"
        options={[
          { value: "active", label: "Ativos" },
          { value: "archived", label: "Arquivados" },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {found.map((t) => (
        <View
          key={t.id}
          style={{
            borderRadius: 16,
            borderWidth: 1,
            borderColor: palette.line,
            padding: 9,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{justifyContent:"center"}}><TourCover uri={t.coverPhoto} name={t.name} width={94} height={94}/></View>
            <View style={{ flex: 1, gap: 7 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Ver ficha de ${t.name}`} onPress={()=>router.push({pathname:"/tour/[id]",params:{id:t.id}})}><Text style={{ fontSize:19,fontWeight:"800",color:"black" }}>{t.name}</Text></Pressable>
              <Text style={{ fontSize: 14, lineHeight: 20, color: "#333" }}>
                {t.priceOnRequest
                  ? "Preço a combinar"
                  : `Referência: ${money(t.suggestedMode === "group" ? (t.suggestedGroupCents ?? 0) : t.pricePerPersonCents)} ${t.suggestedMode === "group" ? "por grupo" : "por pessoa"}`}
              </Text>
              <Text style={{ fontSize: 14, color: "#333" }}>
                Duração estimada: {durationLabel(t.durationMinutes)}
              </Text>
          <View style={{ flexDirection: "row", gap: 7 }}>
            <View style={{ flex: 1 }}>
              <Button
                compact
                title="Editar"
                icon={Pencil}
                disabled={busy}
                onPress={() =>
                  router.push({
                    pathname: "/tour-editor",
                    params: { id: t.id },
                  })
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                compact
                title={archived ? "Reativar" : "Arquivar"}
                icon={Archive}
                variant="aqua"
                disabled={busy}
                onPress={() => {
                  void toggle(t.id);
                }}
              />
            </View>
          </View>
            </View>
          </View>
        </View>
      ))}
      {!found.length ? <Body>Nenhum passeio neste filtro.</Body> : null}
      <Notice>
        O preço pode ser negociado em cada reserva. Arquivar preserva as
        reservas anteriores.
      </Notice>
    </Screen>
  );
}
