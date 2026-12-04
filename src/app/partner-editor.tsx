import { useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import * as Crypto from "expo-crypto";
import { partnersOf } from "@/domain/partner-catalog";
import { parseMoney } from "@/domain/combo";
import type { PartnerRestaurant } from "@/domain/models";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import { notify } from "@/shared/notify";
import { confirmAction } from "@/shared/confirm";
import { Body, Button, Card, Field, Heading, Notice, Screen, Segmented } from "@/shared/ui";
import { ScreenHeader } from "@/shared/ScreenHeader";

interface MenuForm { id: string; name: string; foods: string; price: string; }
const menuForm = (): MenuForm => ({ id: Crypto.randomUUID(), name: "", foods: "", price: "" });
function numeric(value: string, label: string, max: number, integer = false): number {
  if (!/^\d+([,.]\d{1,2})?$/.test(value.trim())) throw new Error(`Confira ${label}.`);
  const result = Number(value.replace(",", "."));
  if (result < 0 || result > max || (integer && !Number.isInteger(result))) throw new Error(`Confira ${label}.`);
  return result;
}
export default function PartnerEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useAppStore(state => state.data);
  const existing = partnersOf(data).find(partner => partner.id === id);
  const [partnerId] = useState(() => existing?.id ?? Crypto.randomUUID());
  const [name, setName] = useState(existing?.name ?? "");
  const [area, setArea] = useState<PartnerRestaurant["area"]>(existing?.area ?? "centro");
  const [neighborhood, setNeighborhood] = useState(existing?.neighborhood ?? "");
  const [address, setAddress] = useState(existing?.address ?? "");
  const [conditions, setConditions] = useState(existing?.conditions ?? "Confirme disponibilidade e horário com o parceiro.");
  const [menus, setMenus] = useState<MenuForm[]>(() => existing?.menus.map(menu => ({ id: menu.id, name: menu.name, foods: menu.includedItems.join("\n"), price: (menu.pricePerPersonCents / 100).toFixed(2) })) ?? [menuForm()]);
  const [clientKind, setClientKind] = useState<PartnerRestaurant["clientBenefit"]["kind"]>(existing?.clientBenefit.kind ?? "percentage");
  const [clientLabel, setClientLabel] = useState(existing?.clientBenefit.label ?? "");
  const [clientValue, setClientValue] = useState(() => existing?.clientBenefit.kind === "percentage" ? String(existing.clientBenefit.percentage) : existing?.clientBenefit.kind === "fixed" ? (existing.clientBenefit.amountCents / 100).toFixed(2) : "0");
  const [guideKind, setGuideKind] = useState<PartnerRestaurant["guideBenefit"]["kind"]>(existing?.guideBenefit.kind ?? "points");
  const [guideLabel, setGuideLabel] = useState(existing?.guideBenefit.label ?? "");
  const [guideValue, setGuideValue] = useState(() => String(existing?.guideBenefit.kind === "meal" ? existing.guideBenefit.minimumGuests : existing?.guideBenefit.pointsPerGuest ?? 0));
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  function editMenu(index: number, patch: Partial<MenuForm>) {
    setMenus(current => current.map((menu, position) => position === index ? { ...menu, ...patch } : menu));
  }
  async function save() {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      if (![name, neighborhood, address, conditions].every(value => value.trim())) throw new Error("Preencha nome, bairro, endereço e condições do parceiro.");
      if (!menus.length || menus.some(menu => !menu.name.trim() || !menu.foods.trim())) throw new Error("Cada prato precisa de nome, alimentos e preço.");
      const clientBenefit: PartnerRestaurant["clientBenefit"] = clientKind === "percentage"
        ? { kind: "percentage", percentage: numeric(clientValue, "o percentual (0 a 100)", 100), label: clientLabel.trim() || `${clientValue}% de desconto` }
        : clientKind === "fixed" ? { kind: "fixed", amountCents: parseMoney(clientValue), label: clientLabel.trim() || `R$ ${clientValue} de desconto por pessoa` }
        : { kind: "item", label: clientLabel.trim() || "Sem desconto em dinheiro" };
      const amount = numeric(guideValue, "o benefício do guia", guideKind === "points" ? 1000 : 100, true);
      if (guideKind === "meal" && amount < 1) throw new Error("A cortesia precisa de no mínimo 1 pagante.");
      const guideBenefit: PartnerRestaurant["guideBenefit"] = guideKind === "meal"
        ? { kind: "meal", minimumGuests: amount, label: guideLabel.trim() || `Almoço do guia com ${amount} pagantes` }
        : { kind: "points", pointsPerGuest: amount, label: guideLabel.trim() || `${amount} pontos por pessoa` };
      await useAppStore.getState().savePartner({ id: partnerId, name: name.trim(), area, neighborhood: neighborhood.trim(), address: address.trim(), conditions: conditions.trim(),
        menus: menus.map(menu => ({ id: menu.id, name: menu.name.trim(), includedItems: menu.foods.split(/\r?\n/).map(food => food.trim()).filter(Boolean), pricePerPersonCents: parseMoney(menu.price) })), clientBenefit, guideBenefit });
      notify("Parceiro salvo", "Cardápio e preços salvos neste aparelho. Reservas já emitidas mantêm o que foi contratado.");
      router.replace({ pathname: "/partner/[id]", params: { id: partnerId } });
    } catch (error) { notify("Confira os dados", errorMessage(error)); }
    finally { lock.current = false; setBusy(false); }
  }
  if (id && !existing) return <Screen><Heading>Parceiro indisponível</Heading><Button title="Voltar" onPress={() => router.replace("/(tabs)/partners")} /></Screen>;
  return <Screen header={false}>
    <ScreenHeader />
    <Heading>{existing ? "Editar parceiro" : "Novo parceiro"}</Heading>
    <Field label="Nome do restaurante" value={name} onChangeText={setName} editable={!busy} />
    <Segmented options={[{ value: "centro", label: "Centro" }, { value: "ilha", label: "Ilha" }, { value: "btn", label: "BTN" }]} value={area} onChange={setArea} />
    <Field label="Bairro" value={neighborhood} onChangeText={setNeighborhood} editable={!busy} />
    <Field label="Endereço" value={address} onChangeText={setAddress} editable={!busy} />
    <Field label="Condições e horário" value={conditions} onChangeText={setConditions} editable={!busy} multiline />
    <Heading>Pratos e alimentos</Heading>
    <Notice>Um alimento por linha. Exemplo: carne de sol, arroz, feijão e salada em quatro linhas. O preço é por pessoa, antes do desconto.</Notice>
    {menus.map((menu, index) => <Card key={menu.id} title={`Prato ${index + 1}`}>
      <Field label="Nome do prato" value={menu.name} onChangeText={value => editMenu(index, { name: value })} editable={!busy} />
      <Field label="Alimentos e acompanhamentos — um por linha" value={menu.foods} onChangeText={value => editMenu(index, { foods: value })} editable={!busy} multiline />
      <Field label="Preço por pessoa — R$" value={menu.price} onChangeText={value => editMenu(index, { price: value })} keyboardType="decimal-pad" editable={!busy} />
      <Button title="Remover prato" variant="outline" disabled={busy || menus.length <= 1} onPress={() => confirmAction("Remover prato?", "O prato sai do cardápio. Reservas anteriores mantêm seus dados.", () => setMenus(current => current.filter(item => item.id !== menu.id)), true)} />
    </Card>)}
    <Button title="Adicionar prato" variant="outline" disabled={busy} onPress={() => setMenus(current => [...current, menuForm()])} />
    <Card title="Benefício do cliente">
      <Segmented options={[{ value: "percentage", label: "%" }, { value: "fixed", label: "R$ por pessoa" }, { value: "item", label: "Outro / sem desconto" }]} value={clientKind} onChange={value => { setClientKind(value); setClientLabel(""); }} />
      {clientKind !== "item" ? <Field label={clientKind === "percentage" ? "Desconto — %" : "Desconto por pessoa — R$"} value={clientValue} onChangeText={value => { setClientValue(value); setClientLabel(""); }} keyboardType="decimal-pad" editable={!busy} /> : null}
      <Field label="Descrição do benefício — opcional" value={clientLabel} onChangeText={setClientLabel} editable={!busy} />
    </Card>
    <Card title="Benefício do guia">
      <Segmented options={[{ value: "points", label: "Pontos" }, { value: "meal", label: "Almoço cortesia" }]} value={guideKind} onChange={value => { setGuideKind(value); setGuideLabel(""); }} />
      <Field label={guideKind === "points" ? "Pontos por pessoa — 0 se não houver" : "Mínimo de pagantes para cortesia"} value={guideValue} onChangeText={value => { setGuideValue(value); setGuideLabel(""); }} keyboardType="number-pad" editable={!busy} />
      <Field label="Descrição do benefício — opcional" value={guideLabel} onChangeText={setGuideLabel} editable={!busy} />
    </Card>
    <Body>Alterar o cardápio não modifica automaticamente vouchers já emitidos.</Body>
    <Button title="Salvar parceiro e cardápio" loading={busy} onPress={() => { void save(); }} />
    <Button title="Cancelar" variant="outline" disabled={busy} onPress={() => confirmAction("Sair sem salvar?", "As alterações deste formulário serão descartadas.", () => router.back())} />
  </Screen>;
}
