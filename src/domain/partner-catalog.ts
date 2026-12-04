import { restaurants } from "../mocks/tourism.mock";
import { restaurantSchema, type Database, type PartnerRestaurant } from "./models";
export function partnersOf(db: Database): PartnerRestaurant[] { return db.partners ?? restaurants; }
export function savePartner(db: Database, partner: PartnerRestaurant): void {
  const valid = restaurantSchema.parse(partner);
  if (new Set(valid.menus.map(menu => menu.id)).size !== valid.menus.length)
    throw new Error("Cada prato deve ter um identificador diferente.");
  if (valid.menus.some(menu => !menu.includedItems.length))
    throw new Error("Informe os alimentos de cada prato, um por linha.");
  const current = partnersOf(db);
  db.partners = current.some(item => item.id === valid.id)
    ? current.map(item => item.id === valid.id ? valid : item) : [...current, valid];
}
export function removePartner(db: Database, id: string): void {
  db.partners = partnersOf(db).filter(partner => partner.id !== id);
  if (db.draft.restaurantId === id && !db.draft.editingBookingId)
    db.draft = { ...db.draft, mealEnabled: false, restaurantId: "", menuId: "", mealOverride: undefined };
}
export function partnersForDraft(db: Database): PartnerRestaurant[] {
  const list = partnersOf(db);
  const meal = db.draft.mealOverride;
  if (!meal) return list;
  if (!list.some(partner => partner.id === meal.restaurant.id)) return [...list, { ...meal.restaurant, menus: [meal.menu] }];
  return list.map(partner => partner.id === meal.restaurant.id && !partner.menus.some(menu => menu.id === meal.menu.id)
    ? { ...partner, menus: [...partner.menus, meal.menu] } : partner);
}
