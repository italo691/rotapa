import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prepareBooking } from "../src/domain/combo";
import { emptyDraft } from "../src/domain/models";
import { restaurants, trails } from "../src/mocks/tourism.mock";
import { financialSummary } from "../src/domain/agenda";
import { filterBookings } from "../src/domain/booking-list";
function pair() {
  return prepareBooking({ ...emptyDraft(), operationId: randomUUID(), trailId: "umbuzeiro", date: "2099-12-01", time: "08:00", contactName: "Teste", phone: "75999991234", meetingPoint: "Centro", guestNames: "Teste", mealEnabled: true, restaurantId: "centro", menuId: "regional" }, "guide-local", trails, restaurants, randomUUID);
}
test("pagar e cancelar exclui valores dos totais ativos e separa registros anteriores", () => {
  const { booking, voucher } = pair();
  booking.payment = "paid"; booking.settlement = "paid";
  voucher.status = "cancelled";
  const summary = financialSummary([booking], [voucher]);
  for (const value of [summary.total, summary.received, summary.receivable, summary.paidSettlements, summary.pendingSettlements, summary.net]) assert.equal(value, 0);
  assert.equal(summary.cancelledReceived, booking.pricing.totalCents);
  assert.equal(summary.cancelledPaidSettlements, booking.settlementCents);
  assert.equal(booking.payment, "paid");
});
test("cancelamento no status da reserva também elimina contas a receber e a repassar", () => {
  const { booking, voucher } = pair(); booking.status = "cancelled";
  const summary = financialSummary([booking], [voucher]);
  assert.equal(summary.receivable, 0); assert.equal(summary.pendingSettlements, 0);
  assert.equal(summary.cancelledReceived, 0);
});
test("financeiro misto soma apenas reservas não canceladas", () => {
  const active = pair(); const cancelled = pair();
  active.booking.payment = "paid"; cancelled.booking.payment = "paid"; cancelled.voucher.status = "cancelled";
  const summary = financialSummary([active.booking, cancelled.booking], [active.voucher, cancelled.voucher]);
  assert.equal(summary.total, active.booking.pricing.totalCents);
  assert.equal(summary.received, active.booking.pricing.totalCents);
  assert.equal(summary.pendingSettlements, active.booking.settlementCents);
});
test("canceladas não aparecem na lista padrão ou em passadas, mas continuam no filtro explícito", () => {
  const { booking, voucher } = pair(); voucher.status = "cancelled";
  for (const filter of ["all", "upcoming", "past"] as const) assert.equal(filterBookings([booking], [voucher], "", filter, 0).length, 0);
  assert.equal(filterBookings([booking], [voucher], "", "cancelled", 0).length, 1);
});
