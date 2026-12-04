import { ReservationParticipants, type ParticipantsHandle } from "@/shared/ReservationParticipants";
import { changeParticipant, resizeParticipants, participantRows } from "@/domain/participants";
import { useEffect, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Crypto from "expo-crypto";
import { referencePrice } from "@/domain/catalog";
import { DateFields } from "@/shared/DateFields";
import { notify } from "@/shared/notify";
import { selectRestaurant, setMealEnabled } from "@/domain/meal-selection";
import { confirmAction } from "@/shared/confirm";
import { partnersForDraft } from "@/domain/partner-catalog";
import { catalogForDraft } from "@/domain/booking-management";
import { MealCustomization } from "@/shared/MealCustomization";
import { calculateCombo, startDate } from "@/domain/combo";
import type { ComboPackage } from "@/domain/models";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import {
  Body,
  Button,
  Card,
  Choice,
  Field,
  Heading,
  Notice,
  Screen,
  Segmented,
  palette,
} from "@/shared/ui";
import { Masthead } from "@/shared/Masthead";
import { Steps } from "@/shared/Steps";
import { Check, Utensils } from "lucide-react-native";
import { ReservationPhoneField, type ReservationPhoneHandle } from "@/shared/ReservationPhoneField";
import { normalizePhone } from "@/domain/phone";
import { TourCover } from "@/shared/TourCover";
import { Text } from "react-native";
import { money } from "@/shared/format";
export default function CreateComboScreen() {
  const {mealSelection} = useLocalSearchParams<{mealSelection?:string}>();
  const { data, patchDraft, resetDraft, saveBooking, draftError, phoneSession } =
    useAppStore();
  const d = data.draft;
  const phoneInput = useRef<ReservationPhoneHandle>(null);
  const participantsInput = useRef<ParticipantsHandle>(null);
  const restaurants = partnersForDraft(data);
  const trails = catalogForDraft(data).filter((t) => !t.archived);
  const selectedTrail = trails.find((t) => t.id === d.trailId);
  const names = participantRows(d.guestNames, d.payingGuests);
  function guestCount(count: number) {
    const apply = () => patchDraft(current => resizeParticipants(current, count));
    if (count < d.payingGuests && names.slice(count).some((n) => n.trim()))
      confirmAction(
        "Remover participante?",
        "O nome do último participante será removido do rascunho.",
        apply,
      );
    else apply();
  }
  const [step, setStep] = useState<1 | 2 | 3>(1),
    [busy, setBusy] = useState(false);
  useEffect(() => { setStep(1); }, [phoneSession]);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectingTrail, setSelectingTrail] = useState(false);
  const busyRef = useRef(false);
  useEffect(() => { setFormError(null); }, [d.phone, d.contactName, d.meetingPoint, d.guestNames, d.date, d.time, d.trailId]);
  useEffect(() => {
    if (!d.operationId) patchDraft({ operationId: Crypto.randomUUID() });
  }, [d.operationId, patchDraft]);
  useEffect(() => {
    if (!mealSelection) return;
    const current = useAppStore.getState().data.draft;
    try {
      calculateCombo({...current,mealEnabled:false},catalogForDraft(useAppStore.getState().data),partnersForDraft(useAppStore.getState().data));
      startDate(current.date,current.time);
      setStep(2);
      setFormError(null);
    } catch {
      setStep(1);
      setFormError("Restaurante e menu selecionados. Preencha passeio, preço, data e horário para continuar.");
    }
  }, [mealSelection]);
  const saved = !d.editingBookingId ? data.bookings.find((b) => b.operationId === d.operationId) : undefined;
  let tourCombo: ComboPackage | null = null;
  try { tourCombo = calculateCombo({...d,mealEnabled:false}, trails, restaurants); } catch { tourCombo = null; }
  let combo: ComboPackage | null = null;
  let priceError: string | null = null;
  try {
    combo = calculateCombo(d, trails, restaurants);
  } catch (error) {
    priceError = errorMessage(error);
  }
  function advance() {
    setFormError(null);
    try {
      if (step === 1) {
        if (!trails.some((t) => t.id === d.trailId))
          throw new Error("Selecione um passeio.");
        calculateCombo({ ...d, mealEnabled: false }, trails, restaurants);
        startDate(d.date, d.time);
        setStep(2);
      } else {
        calculateCombo(d, trails, restaurants);
        setStep(3);
      }
    } catch (error) {
      setFormError(errorMessage(error));
      notify("Confira os dados", errorMessage(error));
    }
  }
  async function submit() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!phoneInput.current) throw new Error("Reabra a etapa de contato para conferir o telefone.");
      if (!participantsInput.current) throw new Error("Os campos dos participantes ainda não estão prontos. Aguarde e tente novamente.");
      const participants = await participantsInput.current.commit();
      const phone = normalizePhone(await phoneInput.current.commit());
      const id = await saveBooking({ phone, participants, operationId: d.operationId });
      notify(
        "Reserva salva no aparelho",
        "Voucher emitido localmente. Pagamento não confirmado.",
      );
      router.push({ pathname: "/reservation/[id]", params: { id } });
    } catch (error) {
      notify("Não foi possível salvar", errorMessage(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function clear() {
    confirmAction(
      saved ? "Preparar outro pacote?" : "Limpar rascunho?",
      "Reservas já salvas serão mantidas.",
      () => {
        if (busyRef.current) return;
        busyRef.current = true;
        setBusy(true);
        void resetDraft().then(() => { setStep(1); setFormError(null); })
          .catch((error) => notify("Não foi possível limpar", errorMessage(error)))
          .finally(() => { busyRef.current = false; setBusy(false); });
      },
    );
  }
  const restaurant = restaurants.find((r) => r.id === d.restaurantId);
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen header={false} scrollKey={step}>
        <Masthead variant="split" home/>
        <Heading>{d.editingBookingId ? "Editar reserva" : "Criar pacote"}</Heading>
        {d.editingBookingId ? <Notice>Você está editando a reserva existente. Ao salvar, o voucher e o PDF precisarão de atualização. Alterar o total volta o pagamento para Não pago; alterar o repasse exige nova conferência. Não há cobrança ou estorno automático.</Notice> : null}

        {formError ? <Notice error>{formError}</Notice> : null}
        {draftError ? <Notice error>{draftError}</Notice> : null}
        {saved ? (
          <>
            <Card title="Reserva já salva">
              <Body>
                Este rascunho já gerou uma reserva. Você pode consultá-la ou
                preparar outro pacote.
              </Body>
              <Button
                title="Abrir reserva"
                onPress={() =>
                  router.push({
                    pathname: "/reservation/[id]",
                    params: { id: saved.id },
                  })
                }
              />
            </Card>
            <Button
              title="Preparar outro pacote"
              loading={busy}
              onPress={clear}
            />
          </>
        ) : (
          <>
            <Steps step={step}/>
            {step === 1 ? (
              <>
                <View style={{ gap: 8 }}>
                  <Text
                    style={{ fontSize: 15, fontWeight: "700", color: "black" }}
                  >
                    Passeio selecionado
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Selecionar passeio"
                    onPress={() => setSelectingTrail(true)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: palette.line,
                      borderRadius: 12,
                      backgroundColor: "#E5F8F6",
                    }}
                  >
                    {selectedTrail ? (
                      <TourCover uri={selectedTrail.coverPhoto} name={selectedTrail.name} width={44} height={44} />
                    ) : null}
                    <Text
                      style={{
                        flex: 1,
                        fontWeight: "700",
                        fontSize: 17,
                        color: "black",
                      }}
                    >
                      {selectedTrail?.name ?? "Escolha um passeio"}
                    </Text>
                    <Text style={{ fontSize: 20, color: palette.blue }}>⌄</Text>
                  </Pressable>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push("/tour-editor")}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: palette.blue,
                        }}
                      >
                        + Cadastrar passeio
                      </Text>
                    </Pressable>
                    {selectedTrail ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: "/tour/[id]",
                            params: { id: selectedTrail.id },
                          })
                        }
                        style={{ minHeight: 44, justifyContent: "center" }}
                      >
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: "600",
                            color: palette.blue,
                          }}
                        >
                          Ver ficha
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Modal
                    visible={selectingTrail}
                    animationType="slide"
                    onRequestClose={() => setSelectingTrail(false)}
                  >
                    <ScrollView
                      contentContainerStyle={{
                        padding: 24,
                        paddingTop: 56,
                        gap: 14,
                      }}
                    >
                      <Heading>Escolha um passeio</Heading>
                      {trails.map((t) => (
                        <Choice
                          key={t.id}
                          title={t.name}
                          detail={`${t.priceOnRequest ? "Preço a combinar" : money(t.suggestedMode === "group" ? (t.suggestedGroupCents ?? 0) : t.pricePerPersonCents)} • ${t.durationMinutes} min`}
                          selected={d.trailId === t.id}
                          onPress={() => {
                            if (d.trailId !== t.id)
                              patchDraft({
                                trailId: t.id,
                                meetingPoint: d.meetingPoint || t.meetingPoint || "",
                                priceMode: t.suggestedMode ?? "person",
                                negotiatedPrice: referencePrice(t),
                                guideIncluded: true,
                                guideFee: "0,00",
                              });
                            setSelectingTrail(false);
                          }}
                        />
                      ))}
                      <Button
                        title="Voltar"
                        variant="outline"
                        onPress={() => setSelectingTrail(false)}
                      />
                    </ScrollView>
                  </Modal>
                </View>
                <View style={{gap:12}}>
                  <DateFields
                    date={d.date}
                    time={d.time}
                    onChange={patchDraft}
                  />
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      backgroundColor: "white",
                      padding: 4,
                      borderRadius: 12,
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 15,
                        fontWeight: "700",
                        color: "black",
                      }}
                    >
                      Pessoas pagantes
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remover pessoa"
                      disabled={d.payingGuests <= 1}
                      onPress={() => guestCount(d.payingGuests - 1)}
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: palette.line,
                        backgroundColor: "white",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ fontSize: 25, color: palette.blue }}>
                        −
                      </Text>
                    </Pressable>
                    <Text
                      style={{
                        fontSize: 23,
                        fontWeight: "800",
                        color: "black",
                      }}
                    >
                      {d.payingGuests}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Adicionar pessoa"
                      disabled={d.payingGuests >= 100}
                      onPress={() => guestCount(d.payingGuests + 1)}
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        backgroundColor: palette.aqua,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ fontSize: 25, color: "black" }}>+</Text>
                    </Pressable>
                  </View>
                </View>
                <Card title="Preço desta reserva">
                  <Segmented
                    options={[
                      { value: "person", label: "Por pessoa" },
                      { value: "group", label: "Fechado por grupo" },
                    ]}
                    value={d.priceMode ?? "person"}
                    onChange={(priceMode) => {
                      if ((d.priceMode ?? "person") !== priceMode)
                        patchDraft({ priceMode, negotiatedPrice: "" });
                    }}
                  />
                  <Field
                    label={
                      d.priceMode === "group"
                        ? "Valor total do passeio — R$"
                        : "Valor por pessoa — R$"
                    }
                    value={
                      d.negotiatedPrice ??
                      (selectedTrail ? referencePrice(selectedTrail) : "")
                    }
                    onChangeText={(negotiatedPrice) =>
                      patchDraft({ negotiatedPrice })
                    }
                    keyboardType="decimal-pad"
                  />
                  <View style={{backgroundColor:"#C7F1F1",padding:12,borderRadius:12,gap:5}}><Text style={{fontSize:15,color:"black"}}>{d.priceMode === "group" ? `Este valor vale para o grupo de ${d.payingGuests} pessoas.` : `${d.payingGuests} pessoas × ${tourCombo ? money(tourCombo.pricing.unitPriceCents ?? 0) : "valor por pessoa"}`}</Text><Text style={{fontSize:22,fontWeight:"800",color:palette.blue}}>Passeio: {tourCombo ? money(tourCombo.pricing.trailSubtotalCents) : "Informe o valor"}</Text></View>
                  <Pressable accessibilityRole="checkbox" accessibilityLabel="Condução do guia incluída no passeio" accessibilityState={{checked:d.guideIncluded??false}} onPress={()=>patchDraft({guideIncluded:!d.guideIncluded,guideFee:"0,00"})} style={{flexDirection:"row",alignItems:"center",gap:10,minHeight:48}}><View style={{width:27,height:27,borderWidth:1,borderColor:palette.blue,borderRadius:5,backgroundColor:d.guideIncluded?palette.blue:"white",alignItems:"center",justifyContent:"center"}}>{d.guideIncluded?<Check size={23} color="white"/>:null}</View><View style={{flex:1}}><Text style={{fontSize:17,fontWeight:"800",color:"black"}}>Condução do guia incluída</Text><Text style={{fontSize:13,color:"black"}}>{d.guideIncluded ? "Sem taxa adicional do guia." : "Informe a taxa adicional abaixo."}</Text></View></Pressable>
                  {!d.guideIncluded ? <Field label="Taxa adicional do guia por grupo — R$" value={d.guideFee} onChangeText={(guideFee)=>patchDraft({guideFee})} keyboardType="decimal-pad"/> : null}
                  <View style={{flexDirection:"row",gap:10,alignItems:"center",backgroundColor:palette.sand,padding:12,borderRadius:10}}><Utensils color="#B67C20" size={23}/><View style={{flex:1}}><Body>Alimentação será escolhida na próxima etapa.</Body></View></View>
                </Card>
              </>
            ) : null}
            {step === 2 ? (
              <Card title="2. Alimentação">
                <View style={{minHeight:64,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12}}>
                  <View style={{flex:1}}><Body>Incluir alimentação</Body></View>
                  <Switch
                    accessibilityLabel="Incluir alimentação"
                    value={d.mealEnabled}
                    onValueChange={(mealEnabled) =>
                      patchDraft(setMealEnabled(d, mealEnabled))
                    }
                    trackColor={{ false: "#737373", true: "#15803D" }}
                    thumbColor="white"
                  />
                </View>
                {d.mealEnabled ? (
                  <>
                    <Heading>Escolha o restaurante</Heading>
                    {restaurants.map((r) => (
                      <Choice
                        key={r.id}
                        title={r.name}
                        detail={`${r.neighborhood} • ${r.clientBenefit.label}`}
                        selected={d.restaurantId === r.id}
                        onPress={() => {
                          setFormError(null);
                          patchDraft(selectRestaurant(d, r.id, restaurants));
                        }}
                      />
                    ))}
                    {restaurant ? <Heading>Menu de {restaurant.name}</Heading> : <Notice>Selecione um restaurante para ver os menus.</Notice>}
                    {restaurant?.menus.length === 1 ? <Notice>Prato selecionado. Confira os itens e o preço ou ajuste o almoço desta reserva abaixo.</Notice> : null}
                    {restaurant?.menus.map((m) => (
                      <Choice
                        key={m.id}
                        title={m.name}
                        detail={`${m.includedItems.join(", ")}. ${money(m.pricePerPersonCents)} por pessoa, antes do desconto.`}
                        selected={d.menuId === m.id}
                        onPress={() => patchDraft({ menuId: m.id, mealOverride: undefined, mealItems: undefined, mealPrice: undefined, mealName: undefined })}
                      />
                    ))}
                    <MealCustomization draft={d} partners={restaurants} onChange={patchDraft} />
                    {!restaurants.length ? <Notice>Nenhum parceiro cadastrado. Adicione um restaurante em Parceiros ou desative a alimentação.</Notice> : null}
                    {restaurant ? <Body>{restaurant.conditions}</Body> : null}
                  </>
                ) : (
                  <Body>Sem alimentação.</Body>
                )}
              </Card>
            ) : null}
            {step === 3 ? (
              <Card title="3. Responsável e participantes">
                <Field
                  label="Nome do responsável"
                  value={d.contactName}
                  onChangeText={(contactName) => patchDraft({ contactName })}
                  editable={!busy}
                />
                <ReservationPhoneField
                  key={`${d.operationId}:${phoneSession}`}
                  ref={phoneInput}
                  value={d.phone}
                  onChangeText={(phone) => patchDraft({ phone })}
                  editable={!busy}
                />
                <Field
                  label="Ponto de encontro"
                  value={d.meetingPoint}
                  onChangeText={(meetingPoint) => patchDraft({ meetingPoint })}
                  editable={!busy}
                />
                <Body>
                  Preencha um nome para cada pessoa pagante. Inclua o
                  responsável se ele participar.
                </Body>
                <ReservationParticipants
                  key={`${d.operationId}:${phoneSession}:${d.payingGuests}`}
                  ref={participantsInput}
                  count={d.payingGuests}
                  value={d.guestNames}
                  editable={!busy}
                  onChange={(index, name) => patchDraft(current => changeParticipant(current, index, name))}
                  onResponsible={(contactName) => patchDraft({ contactName })}
                />
                <View className="min-h-[64px] flex-row items-center justify-between gap-3">
                  <Body>Participar da fidelidade</Body>
                  <Switch
                    accessibilityLabel="Participar da fidelidade"
                    value={d.loyaltyEnabled}
                    disabled={busy}
                    onValueChange={(loyaltyEnabled) =>
                      patchDraft({ loyaltyEnabled })
                    }
                    trackColor={{ false: "#737373", true: "#15803D" }}
                    thumbColor="white"
                  />
                </View>
                <Body>
                  Não altera o preço. Pontos do parceiro ficam pendentes; não há
                  confirmação por servidor.
                </Body>
              </Card>
            ) : null}
            {step === 3 && combo ? (
              <Card title="Confira antes de salvar">
                <Body>
                  {combo.trail.name} • {d.date} às {d.time}
                </Body>
                <Body>{d.payingGuests} pessoas pagantes</Body>
                <Button
                  title="Editar passeio"
                  variant="outline"
                  disabled={busy}
                  onPress={() => setStep(1)}
                />
                <Body>
                  {combo.meal
                    ? `${combo.meal.restaurant.name} • ${combo.meal.menu.name}`
                    : "Sem alimentação"}
                </Body>
                <Button
                  title="Editar alimentação"
                  variant="outline"
                  disabled={busy}
                  onPress={() => setStep(2)}
                />
              </Card>
            ) : null}
            {step === 1 ? (d.priceMode === "group" && tourCombo ? <View style={{borderWidth:1,borderColor:palette.line,borderRadius:12,overflow:"hidden"}}>{[{label:"Passeio para o grupo",value:tourCombo.pricing.trailSubtotalCents},{label:"Taxa adicional do guia",value:tourCombo.pricing.guideFeeCents},{label:"Subtotal",value:tourCombo.pricing.trailSubtotalCents+tourCombo.pricing.guideFeeCents}].map((row,index)=><View key={row.label} style={{flexDirection:"row",padding:10,gap:8,backgroundColor:index===2?palette.sand:"white"}}><Text style={{flex:1,fontSize:15,fontWeight:index===2?"800":"400",color:"black"}}>{row.label}</Text><Text style={{fontSize:17,fontWeight:"800",color:"black"}}>{money(row.value)}</Text></View>)}</View> : selectedTrail && !tourCombo && priceError ? <Notice error>{priceError}</Notice> : null) : <Card title="Resumo do valor">
              {combo ? (
                <>
                  <Body>{combo.trail.name}</Body>
                  <Body>
                    Passeio: {money(combo.pricing.trailSubtotalCents)}
                  </Body>
                  <Body>
                    Taxa do guia: {money(combo.pricing.guideFeeCents)}
                  </Body>
                  <Body>
                    Alimentação: {money(combo.pricing.mealSubtotalCents)}
                  </Body>
                  <Body>Desconto: −{money(combo.pricing.discountCents)}</Body>
                  <Heading>Total: {money(combo.pricing.totalCents)}</Heading>
                </>
              ) : (
                <Body>{priceError ?? "Selecione as opções."}</Body>
              )}
            </Card>}
            {step < 3 ? (
              <Button title="Continuar" onPress={advance} />
            ) : (
              <Button
                title={d.editingBookingId ? "Salvar alterações da reserva" : "Salvar reserva e emitir voucher"}
                loading={busy}
                onPress={() => {
                  let overlap = false;
                  try {
                    const starts = startDate(d.date, d.time);
                    const end =
                      Date.parse(starts) +
                      (selectedTrail?.durationMinutes ?? 0) * 60000;
                    overlap = data.bookings.some(
                      (b) =>
                        b.status === "confirmed" &&
                        !data.vouchers.some(
                          (v) =>
                            v.bookingId === b.id && v.status === "cancelled",
                        ) &&
                        b.id !== d.editingBookingId &&
                        Date.parse(b.startsAt) < end &&
                        Date.parse(starts) <
                          Date.parse(b.startsAt) +
                            b.contractedPackage.trail.durationMinutes * 60000,
                    );
                  } catch {
                    void submit();
                    return;
                  }
                  if (overlap)
                    confirmAction(
                      "Horário sobreposto",
                      "Existe outro passeio no mesmo intervalo. Confirme somente se houver cobertura para os grupos.",
                      () => {
                        void submit();
                      },
                    );
                  else void submit();
                }}
              />
            )}
            {step === 1 ? <Text style={{fontSize:13,color:"black"}}>ⓘ Alterar aqui não muda o preço do catálogo. Se a quantidade mudar, revise o preço fechado antes de salvar.</Text> : null}
            {step > 1 ? (
              <Button
                title="Voltar"
                variant="outline"
                disabled={busy}
                onPress={() => { setFormError(null); setStep(step === 3 ? 2 : 1); }}
              />
            ) : null}
            <Button
              title="Limpar rascunho"
              variant="outline"
              disabled={busy}
              onPress={clear}
            />
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
