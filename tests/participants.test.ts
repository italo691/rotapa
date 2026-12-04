import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { emptyDraft, type Draft } from "../src/domain/models";
import { changeParticipant, resizeParticipants, validateParticipants } from "../src/domain/participants";
import { createTextCommit } from "../src/domain/text-commit";
import { createSingleFlight } from "../src/domain/single-flight";
import { confirmedContactDraft } from "../src/domain/reservation-contact";
import { prepareBooking } from "../src/domain/combo";
import { createRepository } from "../src/data/repository";
import { trails, restaurants } from "../src/mocks/tourism.mock";

function draft(): Draft {
  return { ...emptyDraft(), operationId: randomUUID(), trailId: "umbuzeiro", date: "2099-12-01", time: "08:00", contactName: "Responsável de teste", phone: "75999991234", meetingPoint: "Ponto de teste", payingGuests: 3, guestNames: "Ana\nBruno\n" };
}
test("falha de validação anterior não fica presa depois de preencher o participante", async () => {
  const flight = createSingleFlight<ReturnType<typeof prepareBooking>>();
  let current = draft();
  const save = () => flight.run(() => prepareBooking(current, "guide-local", trails, restaurants, randomUUID));
  await assert.rejects(save(), /Participante 3/);
  current = { ...current, ...changeParticipant(current, 2, "Cecília") };
  assert.deepEqual((await save()).booking.guests, ["Ana", "Bruno", "Cecília"]);
});
test("trava permite nova tentativa após erro assíncrono e impede gravação duplicada em andamento", async () => {
  const flight = createSingleFlight<number>();
  await assert.rejects(flight.run(async () => { throw new Error("Falha de escrita"); }), /escrita/);
  let finish: (value: number) => void = () => undefined;
  let calls = 0;
  const first = flight.run(() => { calls += 1; return new Promise<number>(resolve => { finish = resolve; }); });
  assert.equal(flight.run(() => 99), first);
  await Promise.resolve();
  finish(7);
  assert.equal(await first, 7);
  assert.equal(calls, 1);
  assert.equal(await flight.run(() => 8), 8);
});
test("edições consecutivas usam a lista atual sem apagar os nomes anteriores", () => {
  let current = { ...draft(), guestNames: "\n\n" };
  for (const [index, name] of ["Ana", "Bruno", "Cecília"].entries())
    current = { ...current, ...changeParticipant(current, index, name) };
  assert.deepEqual(validateParticipants(current.guestNames, 3), ["Ana", "Bruno", "Cecília"]);
  current = { ...current, ...changeParticipant(current, 1, "Bruno Silva") };
  assert.equal(current.guestNames, "Ana\nBruno Silva\nCecília");
});
test("aumentar e diminuir quantidade preserva os nomes das posições mantidas", () => {
  let current = { ...draft(), guestNames: "Ana\nBruno\nCecília" };
  current = { ...current, ...resizeParticipants(current, 4) };
  assert.equal(current.guestNames, "Ana\nBruno\nCecília\n");
  assert.throws(() => validateParticipants(current.guestNames, 4), /Participante 4/);
  current = { ...current, ...resizeParticipants(current, 2) };
  assert.deepEqual(validateParticipants(current.guestNames, 2), ["Ana", "Bruno"]);
});
test("validação informa posições vazias sem deslocar ou contar o responsável duas vezes", () => {
  assert.throws(() => validateParticipants("Ana\n  \nCecília", 3), /Participante 2/);
  assert.throws(() => validateParticipants("Ana\nBruno\nCecília", 2), /mais nomes/);
  assert.deepEqual(validateParticipants("  Ana Maria  \r\nJosé Luís\rCecília", 3), ["Ana Maria", "José Luís", "Cecília"]);
  assert.deepEqual(validateParticipants("Ana", 1), ["Ana"]);
  assert.throws(() => resizeParticipants(draft(), 0));
  assert.throws(() => resizeParticipants(draft(), 101));
});
test("último nome digitado é confirmado pelo teclado antes de salvar", async () => {
  const field = createTextCommit("", { timeout: "Confirme o participante", failed: "Falha", closed: "Fechado" });
  let blurred = false;
  const pending = field.commit(true, () => { blurred = true; });
  assert.equal(blurred, true);
  field.ended("Cecília");
  assert.equal(await pending, "Cecília");
});
test("teclado sem resposta não mantém carregamento e permite corrigir o nome", async () => {
  const field = createTextCommit("", { timeout: "Confirme o participante", failed: "Falha", closed: "Fechado" }, 10);
  await assert.rejects(field.commit(true, () => undefined), /participante/);
  field.changed("Cecília");
  assert.equal(await field.commit(false, () => undefined), "Cecília");
});
test("reserva persiste todos os nomes confirmados mesmo se o rascunho anterior está incompleto", async () => {
  const original = draft();
  const confirmed = confirmedContactDraft(original, { operationId: original.operationId, phone: original.phone, participants: { count: 3, names: "Ana\nBruno\nCecília" } });
  const pair = prepareBooking(confirmed, "guide-local", trails, restaurants, randomUUID);
  let raw: string | null = null;
  const storage = { getItem: async () => raw, setItem: async (_key: string, value: string) => { raw = value; } };
  await createRepository(storage).save(pair.booking, pair.voucher);
  const reopened = await createRepository(storage).read();
  assert.deepEqual(reopened.bookings[0]?.guests, ["Ana", "Bruno", "Cecília"]);
  assert.equal(original.guestNames, "Ana\nBruno\n");
});
test("confirmação não pode usar quantidade ou operação de outro rascunho", () => {
  const current = draft();
  assert.throws(() => confirmedContactDraft(current, { operationId: current.operationId, phone: current.phone, participants: { count: 2, names: "Ana\nBruno" } }), /quantidade/);
  assert.throws(() => confirmedContactDraft(current, { operationId: "outra", phone: current.phone, participants: { count: 3, names: "Ana\nBruno\nCecília" } }), /rascunho mudou/);
});
