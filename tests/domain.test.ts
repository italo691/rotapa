import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import {
  calculateCombo,
  parseMoney,
  prepareBooking,
  startDate,
  canPresent,
  qrPayload,
} from "../src/domain/combo";
import { databaseSchema, emptyDraft } from "../src/domain/models";
import { trails, restaurants } from "../src/mocks/tourism.mock";
import { escapeHtml, pdfHtml } from "../src/services/pdf-html";
const now = Date.parse("2026-11-22T12:00:00Z");
const draft = () => ({
  ...emptyDraft(),
  operationId: randomUUID(),
  trailId: "umbuzeiro",
  payingGuests: 3,
  guideFee: "50,00",
  mealEnabled: true,
  restaurantId: "centro",
  menuId: "regional",
  date: "2026-12-15",
  time: "08:00",
  contactName: "Carlos Rafael",
  phone: "75999999999",
  meetingPoint: "Ponto de teste",
  guestNames: "Carlos Rafael\nMaria Silva\nJoão Santos",
});
test("combo de três pessoas totaliza R$ 411,50", () => {
  const combo = calculateCombo(draft(), trails, restaurants);
  assert.equal(combo.pricing.totalCents, 41150);
  assert.equal(combo.pricing.discountCents, 1350);
});
test("alimentação desativada remove subtotal e desconto", () => {
  const combo = calculateCombo(
    { ...draft(), mealEnabled: false },
    trails,
    restaurants,
  );
  assert.equal(combo.meal, null);
  assert.equal(combo.pricing.mealSubtotalCents, 0);
  assert.equal(combo.pricing.discountCents, 0);
  assert.equal(combo.pricing.totalCents, 29000);
});
test("desconto fixo é aplicado por pagante", () => {
  const combo = calculateCombo(
    { ...draft(), restaurantId: "btn", menuId: "caseiro" },
    trails,
    restaurants,
  );
  assert.equal(combo.pricing.discountCents, 1500);
  assert.equal(combo.pricing.totalCents, 38000);
});
test("valores monetários não aceitam negativo, NaN nem casas excedentes", () => {
  assert.equal(parseMoney("0,01"), 1);
  assert.equal(parseMoney("50.5"), 5050);
  for (const value of ["-1", "NaN", "10,999", "1.000,00", ""])
    assert.throws(() => parseMoney(value));
});
test("calendário inválido e horários passados são rejeitados", () => {
  assert.throws(() => startDate("2026-02-30", "08:00", now));
  assert.throws(() => startDate("2026-12-15", "24:00", now));
  assert.throws(() => startDate("2020-01-01", "08:00", now));
  assert.equal(
    startDate("2026-12-15", "08:00", now),
    "2026-12-15T11:00:00.000Z",
  );
});
test("quantidade de participantes deve corresponder aos pagantes", () => {
  assert.throws(
    () =>
      prepareBooking(
        { ...draft(), guestNames: "Carlos" },
        "guide-local",
        trails,
        restaurants,
        randomUUID,
        now,
      ),
    /3 nome/,
  );
});
test("reserva guarda snapshot independente do catálogo", () => {
  const prepared = prepareBooking(
    draft(),
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
  assert.equal(prepared.booking.pricing.guideFeeCents, 5000);
  assert.equal(prepared.booking.settlementCents, 12150);
  assert.notEqual(prepared.booking.contractedPackage.trail, trails[0]);
  assert.equal(prepared.voucher.bookingId, prepared.booking.id);
  assert.equal(prepared.voucher.syncStatus, "pending");
});
test("fidelidade do parceiro gera apenas pontos pendentes", () => {
  const prepared = prepareBooking(
    { ...draft(), restaurantId: "ilha", menuId: "peixe", loyaltyEnabled: true },
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
  assert.equal(prepared.booking.loyaltyPointsPending, 30);
});
test("voucher cancelado ou expirado não pode ser apresentado", () => {
  const { booking, voucher } = prepareBooking(
    draft(),
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
  assert.equal(canPresent(booking, voucher, now), true);
  assert.equal(
    canPresent(booking, { ...voucher, status: "cancelled" }, now),
    false,
  );
  assert.equal(
    canPresent(booking, voucher, Date.parse(voucher.validUntil)),
    false,
  );
});
test("QR não inclui nomes nem telefones", () => {
  const { voucher } = prepareBooking(
    draft(),
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
  const payload = qrPayload(voucher);
  assert.ok(!payload.includes("Carlos"));
  assert.ok(!payload.includes("759999"));
});
test("PDF escapa dados e rejeita imagem inválida", () => {
  const { booking, voucher } = prepareBooking(
    draft(),
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
  assert.equal(escapeHtml('<script>"&'), "&lt;script&gt;&quot;&amp;");
  assert.throws(() => pdfHtml(booking, voucher, "invalid"));
  const html = pdfHtml(
    { ...booking, contactName: "<script>alert(1)</script>" },
    voucher,
    "iVBORw0KGgoAAA==",
  );
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
});
test("banco rejeita soma inconsistente", () => {
  const { booking, voucher } = prepareBooking(
    draft(),
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
  assert.throws(() =>
    databaseSchema.parse({
      schemaVersion: 1,
      guide: { id: "g", name: "Guia", active: true },
      draft: emptyDraft(),
      bookings: [
        { ...booking, pricing: { ...booking.pricing, totalCents: 1 } },
      ],
      vouchers: [voucher],
    }),
  );
});
