import { TourInformation } from "@/shared/TourInformation";
import { GuideInformation } from "@/shared/GuideInformation";
import { router, useLocalSearchParams } from "expo-router";
import { TourCover } from "@/shared/TourCover";
import { catalogOf, referencePrice } from "@/domain/catalog";
import { useAppStore } from "@/store/useAppStore";
import { Button, Heading, Screen } from "@/shared/ui";
export default function TourDetails() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, patchDraft } = useAppStore();
  const trail = catalogOf(data).find((t) => t.id === id);
  if (!trail)
    return (
      <Screen headerVariant="simple">
        <Heading>Passeio não encontrado</Heading>
      </Screen>
    );
  return (
    <Screen headerVariant="simple">
      <TourCover uri={trail.coverPhoto} name={trail.name} />
      <Heading>{trail.name}</Heading>
      <TourInformation trail={trail} />
      <GuideInformation />
      <Button
        title="Selecionar para o pacote"
        disabled={!!trail.archived}
        onPress={() => {
          if (
            data.bookings.some((b) => b.operationId === data.draft.operationId)
          ) {
            router.navigate("/(tabs)/create-combo");
            return;
          }
          patchDraft({
            trailId: trail.id,
            meetingPoint: data.draft.meetingPoint || trail.meetingPoint || "",
            priceMode: trail.suggestedMode ?? "person",
            negotiatedPrice: referencePrice(trail),
            guideIncluded: true,
            guideFee: "0,00",
          });
          router.navigate("/(tabs)/create-combo");
        }}
      />
      <Button
        title="Editar informações"
        variant="aqua"
        onPress={() =>
          router.push({ pathname: "/tour-editor", params: { id: trail.id } })
        }
      />
    </Screen>
  );
}
