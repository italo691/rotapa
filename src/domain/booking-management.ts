import { receivedCents } from "./payments";
import { catalogOf } from "./catalog";
import { emptyDraft, type Database, type Draft, type Booking, type Voucher } from "./models";
export function catalogForDraft(db: Database) {
  const list = catalogOf(db);
  const trail = db.bookings.find(booking => booking.id === db.draft.editingBookingId)?.contractedPackage.trail;
  return trail ? [...list.filter(item => item.id !== trail.id), { ...trail, archived: false }] : list;
}
export function draftForBooking(db: Database, id: string): Draft {
  const booking = db.bookings.find(item => item.id === id);
  const voucher = db.vouchers.find(item => item.bookingId === id);
  if (!booking || !voucher || booking.status !== "confirmed" || voucher.status !== "issued")
    throw new Error("Somente reservas confirmadas com voucher emitido podem ser editadas.");
  const local = new Date(Date.parse(booking.startsAt) - 3 * 3600000).toISOString();
  const meal = booking.contractedPackage.meal;
  return { ...emptyDraft(), operationId: booking.operationId, editingBookingId: id,
    editingRevision: booking.revision, trailId: booking.contractedPackage.trail.id,
    payingGuests: booking.guests.length, guestNames: booking.guests.join("\n"),
    date: local.slice(0, 10), time: local.slice(11, 16), contactName: booking.contactName,
    phone: booking.phone, meetingPoint: booking.meetingPoint,
    priceMode: booking.pricing.priceMode ?? "person",
    negotiatedPrice: ((booking.pricing.unitPriceCents ?? booking.contractedPackage.trail.pricePerPersonCents) / 100).toFixed(2),
    guideFee: (booking.pricing.guideFeeCents / 100).toFixed(2), guideIncluded: booking.pricing.guideFeeCents === 0,
    mealEnabled: !!meal, restaurantId: meal?.restaurant.id ?? "", menuId: meal?.menu.id ?? "",
    mealOverride: meal ?? undefined, loyaltyEnabled: booking.contractedPackage.loyaltyEnabled };
}
export function reviseBooking(db: Database, id: string, expectedRevision: number, prepared: { booking: Booking; voucher: Voucher }): void {
  const index = db.bookings.findIndex(item => item.id === id);
  const old = db.bookings[index];
  const vi = db.vouchers.findIndex(item => item.bookingId === id);
  const voucher = db.vouchers[vi];
  if (!old || !voucher || old.status !== "confirmed" || voucher.status !== "issued") throw new Error("A reserva foi removida ou cancelada. Reabra a lista.");
  if (old.revision !== expectedRevision) throw new Error("A reserva foi alterada. Reabra a edição antes de salvar.");
  const next = prepared.booking;
  const sameShares = old.pricing.totalCents === next.pricing.totalCents && JSON.stringify(old.guests) === JSON.stringify(next.guests);
  if (receivedCents(old) > 0 && !sameShares) throw new Error("Não é possível alterar participantes ou valor após receber pagamentos. Preserve os registros financeiros.");
  const sameSettlement = old.settlementCents === next.settlementCents && old.contractedPackage.meal?.restaurant.id === next.contractedPackage.meal?.restaurant.id;
  db.bookings[index] = { ...next, id: old.id, operationId: old.operationId, guideId: old.guideId, createdAt: old.createdAt,
    revision: old.revision + 1, participantPaid: sameShares ? old.participantPaid : undefined, payment: next.pricing.totalCents === 0 ? "paid" : sameShares ? old.payment : "unpaid",
    settlement: sameSettlement ? old.settlement : next.settlement };
  db.vouchers[vi] = { ...prepared.voucher, id: voucher.id, bookingId: old.id, code: voucher.code,
    createdAt: voucher.createdAt, revision: voucher.revision + 1, localPdfUri: null, localPdfRevision: undefined };
}
export function cancelBooking(db: Database, id: string): void {
  const booking = db.bookings.find(item => item.id === id);
  const voucher = db.vouchers.find(item => item.bookingId === id);
  if (!booking || !voucher) throw new Error("Reserva não encontrada.");
  if (booking.status === "cancelled" && voucher.status === "cancelled") return;
  const now = new Date().toISOString();
  booking.status = "cancelled"; booking.updatedAt = now; booking.revision += 1; booking.loyaltyPointsPending = 0;
  voucher.status = "cancelled"; voucher.updatedAt = now; voucher.revision += 1; voucher.localPdfUri = null; voucher.localPdfRevision = undefined;
}
export function deleteBooking(db: Database, id: string, operationId: string): void {
  const booking = db.bookings.find(item => item.id === id);
  if (!booking) throw new Error("Reserva não encontrada.");
  db.bookings = db.bookings.filter(item => item.id !== id);
  db.vouchers = db.vouchers.filter(item => item.bookingId !== id);
  if (db.draft.editingBookingId === id || db.draft.operationId === booking.operationId)
    db.draft = { ...emptyDraft(), operationId };
}
