import { router, useLocalSearchParams } from "expo-router";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import { selectRestaurant } from "@/domain/meal-selection";
import { confirmAction } from "@/shared/confirm";
import { notify } from "@/shared/notify";
import { partnersOf } from "@/domain/partner-catalog";
import { useRef, useState } from "react";
import { Body, Button, Card, Heading, Notice, Screen } from "@/shared/ui";
import { money } from "@/shared/format";
export default function PartnerDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const restaurants = partnersOf(useAppStore(state => state.data));
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const restaurant =
    typeof id === "string" ? restaurants.find((r) => r.id === id) : undefined;
  if (!restaurant)
    return (
      <Screen>
        <Heading>Parceiro não encontrado</Heading>
        <Button
          title="Voltar aos parceiros"
          onPress={() => router.replace("/(tabs)/partners")}
        />
      </Screen>
    );
  function useMenu(menuId: string) {
    if (!restaurant) return;
    const state = useAppStore.getState();
    if (!state.data.draft.editingBookingId && state.data.bookings.some((booking) => booking.operationId === state.data.draft.operationId)) {
      notify("Pacote já salvo", "Abra Criar e toque em Preparar outro pacote antes de escolher um novo restaurante.");
      return;
    }
    const apply = () => {
      try {
        const current = useAppStore.getState().data.draft;
        useAppStore.getState().patchDraft({...selectRestaurant(current, restaurant.id, restaurants),menuId});
        router.navigate({pathname:"/(tabs)/create-combo",params:{mealSelection:String(Date.now())}});
      } catch(error) { notify("Não foi possível selecionar",errorMessage(error)); }
    };
    const current = state.data.draft;
    if (current.mealEnabled && current.restaurantId && (current.restaurantId !== restaurant.id || current.menuId !== menuId))
      confirmAction("Trocar alimentação?","O restaurante e o menu atuais do rascunho serão substituídos. Passeio e participantes serão mantidos.",apply);
    else apply();
  }
  return (
    <Screen>
      <Heading>{restaurant.name}</Heading>
      <Notice>Confira o cardápio e o preço com o parceiro. Reservas emitidas mantêm os dados contratados.</Notice>
      <Button title="Editar parceiro e cardápio" variant="outline" disabled={busy} onPress={() => router.push({ pathname: "/partner-editor", params: { id: restaurant.id } })} />
      <Button title="Remover parceiro" variant="danger" disabled={busy} onPress={() => confirmAction("Remover parceiro?", "O restaurante sai do catálogo local. Reservas emitidas mantêm seus dados. Um pacote novo que ainda não foi salvo precisará escolher outra alimentação.", () => {
        if (lock.current) return;
        lock.current = true; setBusy(true);
        void useAppStore.getState().removePartner(restaurant.id).then(() => router.replace("/(tabs)/partners"))
          .catch(error => notify("Não foi possível remover", errorMessage(error)))
          .finally(() => { lock.current = false; setBusy(false); });
      }, true)} />
      <Card title="Localização">
        <Body>{restaurant.neighborhood}</Body>
        <Body>{restaurant.address}</Body>
      </Card>
      <Card title="Benefícios e condições">
        <Body>Cliente: {restaurant.clientBenefit.label}</Body>
        <Body>Guia: {restaurant.guideBenefit.label}</Body>
        <Body>{restaurant.conditions}</Body>
      </Card>
      {restaurant.menus.map((menu) => (
        <Card key={menu.id} title={menu.name}>
          <Body>{menu.includedItems.join(" • ")}</Body>
          <Heading>{money(menu.pricePerPersonCents)}</Heading>
          <Body>
            Por pessoa, antes de descontos. O montador calcula o valor final.
          </Body>
          <Button title="Usar este menu no pacote" onPress={()=>useMenu(menu.id)}/>
        </Card>
      ))}
      <Button
        title="Abrir montador de pacotes"
        onPress={() => router.navigate("/(tabs)/create-combo")}
      />
      <Body>
        Selecione o parceiro e o menu na etapa Alimentação. Seu rascunho atual
        será preservado.
      </Body>
    </Screen>
  );
}
