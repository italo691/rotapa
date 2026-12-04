import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID, randomBytes } from "node:crypto";
import {
  emptyDatabase,
  emptyDraft,
  databaseSchema,
  type Draft,
} from "../src/domain/models";
import { trails, restaurants } from "../src/mocks/tourism.mock";
import { calculateCombo, prepareBooking } from "../src/domain/combo";
import { conflicts, financialSummary } from "../src/domain/agenda";
import {
  encryptBackup,
  decryptBackup,
  prepareRestoration,
} from "../src/domain/backup";
import { deriveWebPassword } from "../src/domain/password-engine";
import { createRepository } from "../src/data/repository";
const now = Date.parse("2026-11-22T12:00:00Z");
function draft(patch: Partial<Draft> = {}): Draft {
  return {
    ...emptyDraft(),
    operationId: randomUUID(),
    trailId: "umbuzeiro",
    payingGuests: 4,
    guideFee: "50,00",
    date: "2026-12-15",
    time: "08:00",
    contactName: "Ana Souza",
    phone: "75999999999",
    meetingPoint: "Encontro",
    guestNames: "Ana\nJoão\nMaria\nJosé",
    ...patch,
  };
}
const prepare = (patch: Partial<Draft> = {}) =>
  prepareBooking(
    draft(patch),
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    now,
  );
test("preço por pessoa negociado não altera catálogo", () => {
  const p = calculateCombo(
    draft({ negotiatedPrice: "65,00", priceMode: "person" }),
    trails,
    restaurants,
  );
  assert.equal(p.pricing.trailSubtotalCents, 26000);
  assert.equal(trails[0]?.pricePerPersonCents, 8000);
});
test("preço por grupo é único; alimentação continua por pessoa", () => {
  const p = calculateCombo(
    draft({
      priceMode: "group",
      negotiatedPrice: "250,00",
      guideIncluded: true,
      mealEnabled: true,
      restaurantId: "centro",
      menuId: "regional",
    }),
    trails,
    restaurants,
  );
  assert.equal(p.pricing.trailSubtotalCents, 25000);
  assert.equal(p.pricing.guideFeeCents, 0);
  assert.equal(p.pricing.mealSubtotalCents, 18000);
  assert.equal(p.pricing.discountCents, 1800);
  assert.equal(p.pricing.totalCents, 41200);
});
test("valor zero explícito é aceito, preço vazio e negativo são rejeitados", () => {
  assert.equal(
    calculateCombo(
      draft({ negotiatedPrice: "0", guideIncluded: true }),
      trails,
      restaurants,
    ).pricing.totalCents,
    0,
  );
  for (const price of ["", "-1", "NaN", "1,001"])
    assert.throws(() =>
      calculateCombo(draft({ negotiatedPrice: price }), trails, restaurants),
    );
});
test("passeio arquivado não gera reserva e preço a combinar exige valor", () => {
  const t = trails[0];
  assert.ok(t);
  assert.throws(() =>
    calculateCombo(draft(), [{ ...t, archived: true }], restaurants),
  );
  assert.throws(() =>
    calculateCombo(draft(), [{ ...t, priceOnRequest: true }], restaurants),
  );
});
test("snapshot mantém preço negociado e aceita banco antigo", () => {
  const prepared = prepare({
    priceMode: "group",
    negotiatedPrice: "250",
    guideIncluded: true,
  });
  const db = emptyDatabase();
  db.bookings = [prepared.booking];
  db.vouchers = [prepared.voucher];
  assert.equal(databaseSchema.parse(db).bookings[0]?.pricing.totalCents, 25000);
  const old = prepare();
  delete old.booking.pricing.priceMode;
  delete old.booking.pricing.unitPriceCents;
  db.bookings = [old.booking];
  db.vouchers = [old.voucher];
  assert.doesNotThrow(() => databaseSchema.parse(db));
});
test("banco rejeita subtotal fechado adulterado", () => {
  const p = prepare({ priceMode: "group", negotiatedPrice: "250" });
  const db = emptyDatabase();
  db.bookings = [p.booking];
  db.vouchers = [p.voucher];
  p.booking.pricing.unitPriceCents = 50000;
  assert.equal(databaseSchema.safeParse(db).success, false);
});
test("agenda detecta sobreposição e ignora cancelados; horários adjacentes permitidos", () => {
  const a = prepare(),
    b = prepare({ time: "10:00" }),
    c = prepare({ time: "11:00" });
  assert.equal(
    conflicts([a.booking, b.booking], [a.voucher, b.voucher]).length,
    1,
  );
  assert.equal(
    conflicts([a.booking, c.booking], [a.voucher, c.voucher]).length,
    0,
  );
  assert.equal(
    conflicts(
      [a.booking, b.booking],
      [a.voucher, { ...b.voucher, status: "cancelled" }],
    ).length,
    0,
  );
});
test("financeiro separa recebimento e repasses sem inventar lucro", () => {
  const a = prepare({
      mealEnabled: true,
      restaurantId: "centro",
      menuId: "regional",
    }).booking,
    b = prepare({
      guideFee: "0",
      mealEnabled: true,
      restaurantId: "ilha",
      menuId: "peixe",
    }).booking;
  a.payment = "paid";
  a.settlement = "paid";
  const s = financialSummary([a, b]);
  assert.equal(s.received, a.pricing.totalCents);
  assert.equal(s.receivable, b.pricing.totalCents);
  assert.equal(s.net, s.received - s.paidSettlements);
});
test("backup criptografado restaura catálogo e dados sem senha em claro", async () => {
  const db = emptyDatabase(),
    p = prepare();
  db.catalog = trails;
  db.bookings = [p.booking];
  db.vouchers = [{ ...p.voucher, localPdfUri: "file:///aparelho-antigo.pdf" }];
  db.preferences = { version: 1, largeText: true, highContrast: true };
  const raw = await encryptBackup(
    db,
    "senha-exclusiva-backup",
    randomBytes,
    deriveWebPassword,
  );
  assert.equal(raw.includes("Ana Souza"), false);
  assert.equal(raw.includes("senha-exclusiva-backup"), false);
  const payload = await decryptBackup(
    raw,
    "senha-exclusiva-backup",
    deriveWebPassword,
  );
  const restored = prepareRestoration(payload);
  assert.equal(restored.catalog?.length, 3);
  assert.equal(restored.preferences?.largeText, true);
  assert.equal(restored.vouchers[0]?.localPdfUri, null);
  await assert.rejects(() =>
    decryptBackup(raw, "outra-senha-invalida", deriveWebPassword),
  );
  const modified = JSON.parse(raw) as { ciphertext: string };
  modified.ciphertext =
    (modified.ciphertext.startsWith("00") ? "01" : "00") +
    modified.ciphertext.slice(2);
  await assert.rejects(() =>
    decryptBackup(
      JSON.stringify(modified),
      "senha-exclusiva-backup",
      deriveWebPassword,
    ),
  );
});
test("restauração falha sem substituir o banco se armazenamento rejeitar escrita", async () => {
  let raw: string | null = null;
  let fail = false;
  const repo = createRepository({
    getItem: async () => raw,
    setItem: async (_key, value) => {
      if (fail) throw new Error("sem espaço");
      raw = value;
    },
  });
  const before = await repo.read();
  await repo.replace(before);
  fail = true;
  await assert.rejects(() =>
    repo.replace({ ...before, guide: { ...before.guide, name: "Outro" } }),
  );
  assert.equal((await repo.read()).guide.name, before.guide.name);
});
test("AES-GCM do arquivo é interoperável com WebCrypto", async () => {
  const { hexToBytes, utf8ToBytes } = await import("@noble/hashes/utils.js");
  const raw = await encryptBackup(
    emptyDatabase(),
    "senha-backup-interoperavel",
    randomBytes,
    deriveWebPassword,
  );
  const envelope = JSON.parse(raw) as {
    salt: string;
    nonce: string;
    ciphertext: string;
  };
  const keyBytes = hexToBytes(
    await deriveWebPassword("senha-backup-interoperavel", envelope.salt),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(keyBytes),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );
  const decoded = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: Uint8Array.from(hexToBytes(envelope.nonce)),
      additionalData: Uint8Array.from(
        utf8ToBytes("RotaPA backup v1; PBKDF2-SHA256-600000; AES-256-GCM"),
      ),
    },
    key,
    Uint8Array.from(hexToBytes(envelope.ciphertext)),
  );
  const plain: unknown = JSON.parse(new TextDecoder().decode(decoded));
  assert.equal(typeof plain, "object");
  keyBytes.fill(0);
});
