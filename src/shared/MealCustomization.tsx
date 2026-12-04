import type { Draft, PartnerRestaurant } from "@/domain/models";
import { Body, Button, Card, Field, Notice } from "./ui";
export function MealCustomization({ draft, partners, onChange }: {
  draft: Draft; partners: PartnerRestaurant[]; onChange: (patch: Partial<Draft>) => void;
}) {
  const partner = partners.find(item => item.id === draft.restaurantId);
  const menu = partner?.menus.find(item => item.id === draft.menuId);
  if (!partner || !menu) return null;
  const override = draft.mealOverride;
  return <Card title="Almoço desta reserva">
    <Body>Se o preço ou os alimentos forem diferentes no dia, ajuste somente esta reserva. O cardápio padrão do parceiro será mantido.</Body>
    {override ? <>
      <Notice>Ajuste específico desta reserva ativo. O voucher incluirá os alimentos e o preço informados abaixo.</Notice>
      <Field label="Nome do prato contratado" value={draft.mealName ?? override.menu.name} onChangeText={mealName => onChange({ mealName })} />
      <Field label="Alimentos e acompanhamentos — um por linha" value={draft.mealItems ?? override.menu.includedItems.join("\n")} onChangeText={mealItems => onChange({ mealItems })} multiline />
      <Field label="Preço por pessoa nesta reserva — R$" value={draft.mealPrice ?? (override.menu.pricePerPersonCents / 100).toFixed(2)} onChangeText={mealPrice => onChange({ mealPrice })} keyboardType="decimal-pad" />
      <Button title="Usar novamente o cardápio padrão" variant="outline" onPress={() => onChange({ mealOverride: undefined, mealName: undefined, mealItems: undefined, mealPrice: undefined })} />
    </> : <Button title="Ajustar alimentos e preço deste dia" variant="outline" onPress={() => {
      const { menus: _menus, ...restaurant } = partner;
      onChange({ mealOverride: { restaurant, menu }, mealItems: undefined, mealPrice: undefined, mealName: undefined });
    }} />}
  </Card>;
}
