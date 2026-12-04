import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { createRepository, type StorageAdapter } from "../src/data/repository";
import { emptyDraft } from "../src/domain/models";
import { prepareBooking } from "../src/domain/combo";
import { trails, restaurants } from "../src/mocks/tourism.mock";
function memory() {
  let content: string | null = null;
  let fail = false;
  const adapter: StorageAdapter = {
    getItem: async () => content,
    setItem: async (_key, value) => {
      if (fail) throw new Error("Sem espaço");
      content = value;
    },
  };
  return {
    adapter,
    raw: () => content,
    corrupt: () => {
      content = "invalid JSON";
    },
    fail: (value: boolean) => {
      fail = value;
    },
  };
}
function prepared() {
  const d = {
    ...emptyDraft(),
    operationId: randomUUID(),
    trailId: "umbuzeiro",
    date: "2099-12-15",
    time: "08:00",
    contactName: "Carlos",
    phone: "75999999999",
    meetingPoint: "Teste",
    guestNames: "Carlos",
  };
  return prepareBooking(d, "g", trails, restaurants, randomUUID);
}
test("gravação conjunta e persistência após reabrir repositório", async () => {
  const m = memory(),
    repo = createRepository(m.adapter),
    p = prepared();
  await repo.save(p.booking, p.voucher);
  const reopened = await createRepository(m.adapter).read();
  assert.equal(reopened.bookings.length, 1);
  assert.equal(reopened.vouchers.length, 1);
});
test("repetir operação não duplica reserva", async () => {
  const m = memory(),
    repo = createRepository(m.adapter),
    p = prepared();
  await repo.save(p.booking, p.voucher);
  await repo.save(p.booking, p.voucher);
  assert.equal((await repo.read()).bookings.length, 1);
});
test("gravações simultâneas não perdem dados", async () => {
  const m = memory(),
    repo = createRepository(m.adapter),
    a = prepared(),
    b = prepared();
  await Promise.all([
    repo.save(a.booking, a.voucher),
    repo.save(b.booking, b.voucher),
  ]);
  assert.equal((await repo.read()).bookings.length, 2);
});
test("falha de escrita não bloqueia próxima operação nem informa sucesso", async () => {
  const m = memory(),
    repo = createRepository(m.adapter),
    p = prepared();
  m.fail(true);
  await assert.rejects(repo.save(p.booking, p.voucher), /Sem espaço/);
  assert.equal((await repo.read()).bookings.length, 0);
  m.fail(false);
  await repo.save(p.booking, p.voucher);
  assert.equal((await repo.read()).bookings.length, 1);
});
test("dados corrompidos são preservados", async () => {
  const m = memory(),
    repo = createRepository(m.adapter);
  m.corrupt();
  await assert.rejects(repo.read(), /Nada foi apagado/);
  assert.equal(m.raw(), "invalid JSON");
});
test("cancelamento persiste e mantém financeiro e reserva", async () => {
  const m = memory(),
    repo = createRepository(m.adapter),
    p = prepared();
  await repo.save(p.booking, p.voucher);
  await repo.cancelVoucher(p.voucher.id);
  const data = await repo.read();
  assert.equal(data.vouchers[0]?.status, "cancelled");
  assert.equal(data.bookings[0]?.status, "confirmed");
  assert.equal(data.bookings[0]?.payment, "unpaid");
});
