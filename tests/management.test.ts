import { pdfHtml } from "../src/services/pdf-html";
import { prepareRestoration } from "../src/domain/backup";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { createRepository } from "../src/data/repository";
import { emptyDatabase, emptyDraft, databaseSchema, type Draft } from "../src/domain/models";
import { partnersOf, savePartner, removePartner, partnersForDraft } from "../src/domain/partner-catalog";
import { draftForBooking, reviseBooking, deleteBooking, cancelBooking, catalogForDraft } from "../src/domain/booking-management";
import { calculateCombo, prepareBooking, qrPayload } from "../src/domain/combo";
import { trails, restaurants } from "../src/mocks/tourism.mock";
import { selectRestaurant, setMealEnabled } from "../src/domain/meal-selection";

function draft(): Draft {
  return { ...emptyDraft(), operationId: randomUUID(), trailId: "umbuzeiro", date: "2099-12-01", time: "08:00", payingGuests: 2,
    guestNames: "Ana\nBruno", contactName: "Ana", phone: "75999991234", meetingPoint: "Centro", mealEnabled: true, restaurantId: "centro", menuId: "regional" };
}
function prepared() { return prepareBooking(draft(), "guide-local", trails, restaurants, randomUUID); }
function database() {
  const pair = prepared();
  return { ...emptyDatabase(), draft: draft(), bookings: [pair.booking], vouchers: [pair.voucher] };
}
test("parceiro, prato, alimentos e preços persistem offline e podem ser alterados", async () => {
  let raw: string | null = null;
  const storage = { getItem: async () => raw, setItem: async (_key: string, value: string) => { raw = value; } };
  const repo = createRepository(storage);
  const partner = { ...restaurants[0]!, id: "novo", name: "Restaurante de teste", menus: [{ id: "prato", name: "Almoço do dia", includedItems: ["Frango", "Arroz"], pricePerPersonCents: 3500 }] };
  await repo.update(db => savePartner(db, partner));
  const reopened = await createRepository(storage).read();
  assert.equal(partnersOf(reopened).find(item => item.id === "novo")?.menus[0]?.pricePerPersonCents, 3500);
  await repo.update(db => savePartner(db, { ...partner, menus: [{ ...partner.menus[0]!, includedItems: ["Peixe", "Pirão"], pricePerPersonCents: 4800 }] }));
  assert.deepEqual(partnersOf(await repo.read()).find(item => item.id === "novo")?.menus[0]?.includedItems, ["Peixe", "Pirão"]);
});
test("remover todos os parceiros não restaura os exemplos e não muda reservas emitidas", () => {
  const db = database();
  const before = structuredClone(db.bookings[0]);
  for (const partner of partnersOf(db)) removePartner(db, partner.id);
  assert.deepEqual(partnersOf(databaseSchema.parse(db)), []);
  assert.deepEqual(db.bookings[0], before);
  assert.equal(db.draft.mealEnabled, false);
});
test("pratos sem alimentos e identificadores repetidos são recusados", () => {
  const db = emptyDatabase();
  const partner = restaurants[0]!;
  assert.throws(() => savePartner(db, { ...partner, menus: [{ ...partner.menus[0]!, includedItems: [] }] }), /alimentos/);
  assert.throws(() => savePartner(db, { ...partner, menus: [partner.menus[0]!, partner.menus[0]!] }), /identificador/);
});
test("preço e acompanhamentos do dia recalculam desconto e repasse sem mudar catálogo", () => {
  const source = draft();
  const meal = calculateCombo(source, trails, restaurants).meal!;
  const customized = { ...source, mealOverride: meal, mealName: "Almoço especial", mealItems: "Frango\nMacarrão\nSalada", mealPrice: "50,00" };
  const combo = calculateCombo(customized, trails, restaurants);
  assert.equal(combo.pricing.mealSubtotalCents, 10000);
  assert.equal(combo.pricing.discountCents, 1000);
  const pair = prepareBooking(customized, "guide-local", trails, restaurants, randomUUID);
  assert.equal(pair.booking.settlementCents, 9000);
  assert.deepEqual(pair.booking.contractedPackage.meal?.menu.includedItems, ["Frango", "Macarrão", "Salada"]);
  assert.equal(restaurants[0]?.menus[0]?.pricePerPersonCents, 4500);
  assert.equal(restaurants[0]?.menus[0]?.includedItems[0], "Carne de sol");
  assert.throws(() => calculateCombo({ ...customized, mealPrice: "" }, trails, restaurants));
  assert.throws(() => calculateCombo({ ...customized, mealItems: "\n " }, trails, restaurants), /alimentos/);
});
test("trocar restaurante ou desativar alimentação descarta ajuste anterior", () => {
  const source = draft();
  const custom = { ...source, mealOverride: calculateCombo(source, trails, restaurants).meal!, mealPrice: "90", mealItems: "Frango" };
  const selected = selectRestaurant(custom, "ilha", restaurants);
  assert.equal(selected.mealOverride, undefined);
  assert.equal(selected.mealPrice, undefined);
  assert.equal(calculateCombo(selected, trails, restaurants).meal?.menu.pricePerPersonCents, 5500);
  assert.equal(calculateCombo(setMealEnabled(custom, false), trails, restaurants).meal, null);
});
test("editar reserva mantém dados contratados mesmo com cardápio alterado ou parceiro removido", () => {
  const db = database(); const booking = db.bookings[0]!;
  db.draft = draftForBooking(db, booking.id);
  db.partners = [];
  db.catalog = [];
  assert.equal(calculateCombo(db.draft, catalogForDraft(db), partnersForDraft(db)).pricing.totalCents, booking.pricing.totalCents);
});
test("edição substitui a reserva sem duplicar e invalida QR e PDF anteriores", () => {
  const db = database(); const old = db.bookings[0]!; const voucher = db.vouchers[0]!;
  const oldPayload = qrPayload(voucher);
  voucher.localPdfUri = "file:///teste.pdf";
  old.settlement = "paid";
  db.draft = { ...draftForBooking(db, old.id), mealPrice: "60,00", mealItems: "Peixe\nArroz", date: "2099-12-02" };
  const pair = prepareBooking(db.draft, old.guideId, catalogForDraft(db), partnersForDraft(db), randomUUID);
  reviseBooking(db, old.id, old.revision, pair);
  const valid = databaseSchema.parse(db);
  assert.equal(valid.bookings.length, 1); assert.equal(valid.vouchers.length, 1);
  assert.equal(valid.bookings[0]?.id, old.id); assert.equal(valid.vouchers[0]?.id, voucher.id);
  assert.equal(valid.bookings[0]?.revision, old.revision + 1);
  assert.equal(valid.bookings[0]?.payment, "unpaid"); assert.equal(valid.bookings[0]?.settlement, "to_invoice");
  assert.equal(valid.vouchers[0]?.localPdfUri, null);
  assert.notEqual(qrPayload(valid.vouchers[0]!), oldPayload);
  assert.equal(valid.bookings[0]?.contractedPackage.meal?.menu.includedItems[0], "Peixe");
  const html = pdfHtml(valid.bookings[0]!, valid.vouchers[0]!);
  assert.ok(html.includes("Peixe")); assert.ok(!html.includes("Carne de sol"));
});
test("editar sem alterar valores preserva pagamento e repasse já registrados", () => {
  const db = database(); const old = db.bookings[0]!;
  old.payment = "paid"; old.settlement = "paid";
  db.draft = { ...draftForBooking(db, old.id), meetingPoint: "Novo ponto" };
  reviseBooking(db, old.id, old.revision, prepareBooking(db.draft, old.guideId, catalogForDraft(db), partnersForDraft(db), randomUUID));
  assert.equal(db.bookings[0]?.payment, "paid"); assert.equal(db.bookings[0]?.settlement, "paid");
});
test("edição antiga não sobrescreve reserva que mudou e canceladas não podem ser editadas", () => {
  const db = database(); const old = db.bookings[0]!;
  db.draft = draftForBooking(db, old.id);
  const pair = prepareBooking(db.draft, old.guideId, trails, restaurants, randomUUID);
  old.revision += 1;
  const before = JSON.stringify(db);
  assert.throws(() => reviseBooking(db, old.id, old.revision - 1, pair), /alterada/);
  assert.equal(JSON.stringify(db), before);
  cancelBooking(db, old.id);
  assert.throws(() => draftForBooking(db, old.id), /confirmadas/);
});
test("exclusão remove reserva e voucher juntos, inclusive após reabrir o banco", async () => {
  let raw: string | null = null;
  const storage = { getItem: async () => raw, setItem: async (_key: string, value: string) => { raw = value; } };
  const repo = createRepository(storage); const db = database(); const id = db.bookings[0]!.id;
  db.draft = draftForBooking(db, id);
  await repo.replace(db);
  await repo.update(value => deleteBooking(value, id, randomUUID()));
  const reopened = await createRepository(storage).read();
  assert.deepEqual(reopened.bookings, []); assert.deepEqual(reopened.vouchers, []);
  assert.equal(reopened.draft.editingBookingId, undefined); assert.equal(reopened.draft.guestNames, "");
});
test("falha de armazenamento ao excluir preserva os dados anteriores", async () => {
  let raw = JSON.stringify(database());
  const repo = createRepository({ getItem: async () => raw, setItem: async () => { throw new Error("Sem espaço"); } });
  const before = raw; const id = (await repo.read()).bookings[0]!.id;
  await assert.rejects(repo.update(db => deleteBooking(db, id, randomUUID())), /espaço/);
  assert.equal(raw, before); assert.equal((await repo.read()).vouchers.length, 1);
});
test("banco anterior sem catálogo de parceiros continua compatível", () => {
  const valid = databaseSchema.parse(emptyDatabase());
  assert.equal(valid.partners, undefined);
  assert.equal(partnersOf(valid).length, restaurants.length);
});

test("restauração mantém parceiros e ajustes do almoço, inclusive catálogo vazio", () => {
  const db = database();
  db.partners = [];
  db.draft = { ...draftForBooking(db, db.bookings[0]!.id), mealPrice: "55,00", mealItems: "Frango\nArroz" };
  const restored = prepareRestoration({ format: "rotapa-data", version: 1, createdAt: new Date().toISOString(), database: db });
  assert.deepEqual(partnersOf(restored), []);
  assert.equal(restored.draft.mealPrice, "55,00");
  assert.equal(calculateCombo(restored.draft, catalogForDraft(restored), partnersForDraft(restored)).meal?.menu.includedItems[0], "Frango");
});

test("editar contato preserva a ficha contratada após alteração do catálogo de passeios", () => {
  const db = database(); const booking = db.bookings[0]!;
  db.draft = draftForBooking(db, booking.id);
  db.catalog = trails.map(trail => ({ ...trail, name: "Nome novo", durationMinutes: 25 }));
  const combo = calculateCombo(db.draft, catalogForDraft(db), partnersForDraft(db));
  assert.equal(combo.trail.name, booking.contractedPackage.trail.name);
  assert.equal(combo.trail.durationMinutes, booking.contractedPackage.trail.durationMinutes);
});

test("pagamento parcial persiste e impede alteração de valor", async () => {
  const { registerParticipant, receivedCents } = await import("../src/domain/payments");
  const db = database(); const old = db.bookings[0]!;
  registerParticipant(old, 0, old.revision);
  const valid = databaseSchema.parse(JSON.parse(JSON.stringify(db)));
  assert.equal(valid.bookings[0]?.payment, "partial");
  assert.equal(receivedCents(valid.bookings[0]!), receivedCents(old));
  db.draft = { ...draftForBooking(db, old.id), mealPrice: "60,00" };
  const pair = prepareBooking(db.draft, old.guideId, catalogForDraft(db), partnersForDraft(db), randomUUID);
  assert.throws(() => reviseBooking(db, old.id, old.revision, pair), /pagamentos/);
});
