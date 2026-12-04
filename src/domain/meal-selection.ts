import type { Draft, PartnerRestaurant } from "./models";

export function selectRestaurant(
  draft: Draft,
  restaurantId: string,
  partners: PartnerRestaurant[],
): Draft {
  const restaurant = partners.find((partner) => partner.id === restaurantId);
  if (!restaurant || restaurant.menus.length === 0)
    throw new Error("Restaurante indisponível ou sem menu cadastrado.");
  const currentMenu = restaurant.menus.find((menu) => menu.id === draft.menuId);
  const menuId = draft.restaurantId === restaurantId && currentMenu
    ? currentMenu.id
    : restaurant.menus.length === 1
      ? (restaurant.menus[0]?.id ?? "")
      : "";
  return { ...draft, mealEnabled: true, restaurantId, menuId, mealOverride: undefined, mealItems: undefined, mealPrice: undefined, mealName: undefined };
}

export function setMealEnabled(draft: Draft, enabled: boolean): Draft {
  return enabled ? { ...draft, mealEnabled: true } : {
    ...draft, mealEnabled: false, restaurantId: "", menuId: "", mealOverride: undefined, mealItems: undefined, mealPrice: undefined, mealName: undefined,
  };
}
