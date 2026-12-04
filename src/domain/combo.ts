import { validateParticipants } from "./participants";
import { normalizePhone } from "./phone";
import {
  mealSchema,
  bookingSchema,
  draftSchema,
  voucherSchema,
  type Booking,
  type ComboPackage,
  type Draft,
  type PartnerRestaurant,
  type Trail,
  type Voucher,
} from "./models";
export function parseMoney(value: string): number {
  const normalized = value.trim();
  if (!/^\d+([,.]\d{1,2})?$/.test(normalized))
    throw new Error(
      "Informe um valor como 50 ou 50,00, sem separador de milhar.",
    );
  const [whole = "0", fraction = ""] = normalized.replace(",", ".").split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result) || result > 100_000_000)
    throw new Error("Taxa acima do limite permitido.");
  return result;
}
export function startDate(
  date: string,
  time: string,
  now = Date.now(),
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time))
    throw new Error("Use data AAAA-MM-DD e horário HH:MM.");
  const year = Number(date.slice(0, 4)),
    month = Number(date.slice(5, 7)),
    day = Number(date.slice(8, 10));
  const hour = Number(time.slice(0, 2)),
    minute = Number(time.slice(3, 5));
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 2000 ||
    month < 1 ||
    month > 12 ||
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  )
    throw new Error("Data ou horário inválido.");
  const result = `${date}T${time}:00-03:00`;
  if (Date.parse(result) <= now)
    throw new Error("O passeio deve começar no futuro.");
  return new Date(result).toISOString();
}
export function calculateCombo(
  draft: Draft,
  catalog: Trail[],
  partners: PartnerRestaurant[],
): ComboPackage {
  const valid = draftSchema.parse(draft);
  const trail = catalog.find((t) => t.id === valid.trailId);
  if (!trail || trail.archived) throw new Error("Selecione um passeio ativo.");
  let meal: ComboPackage["meal"] = null;
  if (valid.mealEnabled) {
    const partner = partners.find((p) => p.id === valid.restaurantId);
    const menu = partner?.menus.find((m) => m.id === valid.menuId);
    if (!partner || !menu)
      throw new Error("Escolha restaurante e menu ou desative a alimentação.");
    const { menus: _menus, ...restaurant } = partner;
    const override = valid.mealOverride;
    if (override && override.restaurant.id === partner.id && override.menu.id === menu.id) {
      const items = valid.mealItems === undefined ? override.menu.includedItems : valid.mealItems.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
      if (!items.length) throw new Error("Informe os alimentos do prato desta reserva.");
      if (valid.mealName !== undefined && !valid.mealName.trim()) throw new Error("Informe o nome do prato desta reserva.");
      meal = mealSchema.parse({ ...override, menu: { ...override.menu, name: valid.mealName ?? override.menu.name,
        includedItems: items, pricePerPersonCents: valid.mealPrice === undefined ? override.menu.pricePerPersonCents : parseMoney(valid.mealPrice) } });
    } else meal = { restaurant, menu };
  }
  const priceMode = valid.priceMode ?? "person";
  if (valid.negotiatedPrice === undefined && trail.priceOnRequest)
    throw new Error("Informe o preço negociado do passeio.");
  const unitPriceCents =
    valid.negotiatedPrice !== undefined
      ? parseMoney(valid.negotiatedPrice)
      : trail.pricePerPersonCents;
  const trailSubtotalCents =
    unitPriceCents * (priceMode === "person" ? valid.payingGuests : 1);
  const guideFeeCents = valid.guideIncluded ? 0 : parseMoney(valid.guideFee);
  const mealSubtotalCents =
    (meal?.menu.pricePerPersonCents ?? 0) * valid.payingGuests;
  const benefit = meal?.restaurant.clientBenefit;
  let discountCents = 0;
  if (benefit?.kind === "percentage")
    discountCents = Math.round((mealSubtotalCents * benefit.percentage) / 100);
  if (benefit?.kind === "fixed")
    discountCents = benefit.amountCents * valid.payingGuests;
  discountCents = Math.min(mealSubtotalCents, discountCents);
  const totalCents =
    trailSubtotalCents + guideFeeCents + mealSubtotalCents - discountCents;
  if (!Number.isSafeInteger(totalCents) || totalCents > 100_000_000)
    throw new Error("O total ultrapassa o limite permitido.");
  return {
    trail,
    meal,
    loyaltyEnabled: valid.loyaltyEnabled,
    pricing: {
      payingGuests: valid.payingGuests,
      priceMode,
      unitPriceCents,
      trailSubtotalCents,
      guideFeeCents,
      mealSubtotalCents,
      discountCents,
      totalCents,
    },
  };
}
export function prepareBooking(
  draft: Draft,
  guideId: string,
  catalog: Trail[],
  partners: PartnerRestaurant[],
  makeId: () => string,
  now = Date.now(),
): { booking: Booking; voucher: Voucher } {
  if (!draft.operationId)
    throw new Error(
      "Reabra o montador para preparar o identificador da operação.",
    );
  const combo = calculateCombo(draft, catalog, partners);
  const guests = validateParticipants(draft.guestNames, draft.payingGuests);
  if (!draft.contactName.trim()) throw new Error("Informe o nome do responsável pela reserva.");
  if (!draft.meetingPoint.trim()) throw new Error("Informe o ponto de encontro.");
  const phone = normalizePhone(draft.phone);
  const startsAt = startDate(draft.date, draft.time, now);
  const createdAt = new Date(now).toISOString();
  const id = makeId();
  const points = combo.meal?.restaurant.guideBenefit;
  const booking = bookingSchema.parse({
    id,
    operationId: draft.operationId,
    guideId,
    createdAt,
    updatedAt: createdAt,
    startsAt,
    meetingPoint: draft.meetingPoint.trim(),
    status: "confirmed",
    contactName: draft.contactName.trim(),
    phone,
    guests,
    contractedPackage: {
      trail: { ...combo.trail, coverPhoto: undefined },
      meal: combo.meal,
      loyaltyEnabled: draft.loyaltyEnabled,
    },
    pricing: combo.pricing,
    payment: combo.pricing.totalCents === 0 ? "paid" : "unpaid",
    settlement: combo.meal ? "to_invoice" : "not_applicable",
    settlementCents:
      combo.pricing.mealSubtotalCents - combo.pricing.discountCents,
    loyaltyPointsPending:
      draft.loyaltyEnabled && points?.kind === "points"
        ? points.pointsPerGuest * guests.length
        : 0,
    syncStatus: "pending",
    revision: 1,
  });
  const voucherId = makeId();
  const voucher = voucherSchema.parse({
    id: voucherId,
    bookingId: id,
    code: `PA-${voucherId.slice(0, 8).toUpperCase()}`,
    token: makeId(),
    createdAt,
    updatedAt: createdAt,
    validFrom: startsAt,
    validUntil: new Date(
      Date.parse(startsAt) + (combo.trail.durationMinutes + 360) * 60_000,
    ).toISOString(),
    status: "issued",
    localPdfUri: null,
    syncStatus: "pending",
    revision: 1,
  });
  return { booking, voucher };
}
export function qrPayload(voucher: Voucher): string {
  return JSON.stringify({
    schemaVersion: 1,
    kind: "rotapa-voucher",
    voucherId: voucher.id,
    token: voucher.token,
  });
}
export function canPresent(
  booking: Booking,
  voucher: Voucher,
  now = Date.now(),
): boolean {
  return (
    booking.status !== "cancelled" &&
    voucher.status === "issued" &&
    now < Date.parse(voucher.validUntil)
  );
}
