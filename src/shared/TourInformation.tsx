import { Text, View } from "react-native";
import { Clock, MapPin, Backpack, Footprints, Tag } from "lucide-react-native";
import { Body, Notice, palette } from "./ui";
import { InfoPanel } from "./InfoPanel";
import { durationLabel } from "@/domain/duration";
import { money } from "./format";
import type { Trail } from "@/domain/models";
export function TourInformation({trail, meetingPoint}: {trail: Trail; meetingPoint?: string}) {
 return <View style={{gap:16}}>
      <View
        style={{
          backgroundColor: palette.aqua,
          alignSelf: "flex-start",
          padding: 8,
          borderRadius: 10,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "600", color: "black" }}>
          Informações cadastradas pelo guia
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: "#BDF0F0",
            borderRadius: 12,
            padding: 12,
            gap: 6,
          }}
        >
          <Clock size={21} color={palette.blue} />
          <Text style={{ fontSize: 14, color: "black" }}>Duração estimada</Text>
          <Text style={{ fontSize: 18, fontWeight: "800", color: "black" }}>
            {durationLabel(trail.durationMinutes)}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: "#BDF0F0",
            borderRadius: 12,
            padding: 12,
            gap: 6,
          }}
        >
          <Tag size={21} color={palette.blue}/>
          <Text style={{ fontSize: 14, color: "black" }}>Preço sugerido</Text>
          <Text style={{ fontSize: 18, fontWeight: "800", color: "black" }}>
            {trail.priceOnRequest
              ? "A combinar"
              : money(
                  trail.suggestedMode === "group"
                    ? (trail.suggestedGroupCents ?? 0)
                    : trail.pricePerPersonCents,
                )}
          </Text>
          <Text style={{ fontSize: 12, color: "black" }}>
            {trail.priceOnRequest
              ? "Na reserva"
              : trail.suggestedMode === "group"
                ? "Por grupo"
                : "Por pessoa"}
          </Text>
        </View>
      </View>
      <Body>{trail.description}</Body>
      <InfoPanel title="Incluído" icon={Footprints}>
        {trail.includedItems.length ? (
          trail.includedItems.map((s, i) => <Body key={i}>• {s}</Body>)
        ) : (
          <Body>Não informado.</Body>
        )}
      </InfoPanel>
      <InfoPanel title="O que levar" icon={Backpack}>
        <Body>
          {trail.preparation || "Confirme com o guia antes da saída."}
        </Body>
      </InfoPanel>
      <InfoPanel title="Ponto de encontro" icon={MapPin}>
        <Body>{meetingPoint || trail.meetingPoint || "Definido em cada reserva."}</Body>
      </InfoPanel>
      <Notice>{trail.recommendations || "Confirme acesso e condições do dia antes do passeio."}</Notice>
 </View>;
}
