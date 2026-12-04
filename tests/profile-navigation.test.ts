import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import {
  emptyDatabase,
  databaseSchema,
  guideSchema,
  emptyDraft,
} from "../src/domain/models";
import { profileSchema, emptyProfile } from "../src/domain/profile";
import { prepareBooking } from "../src/domain/combo";
import { filterBookings } from "../src/domain/booking-list";
import { trails, restaurants } from "../src/mocks/tourism.mock";
test("banco anterior continua compatível sem os novos campos de perfil", () => {
  const old = emptyDatabase();
  assert.equal(databaseSchema.parse(old).guide.name, old.guide.name);
  const updated = guideSchema.parse({
    ...old.guide,
    email: "guide@example.com",
    specialties: "Trilhas",
    avatar: "river",
  });
  assert.equal(updated.email, "guide@example.com");
  assert.equal(
    guideSchema.safeParse({ ...updated, email: "incorrect" }).success,
    false,
  );
});
test("preferências validam valores e preservam padrões compatíveis", () => {
  assert.equal(emptyProfile().highContrast, false);
  assert.equal(
    profileSchema.parse({ version: 1, largeText: true }).highContrast,
    false,
  );
  assert.equal(profileSchema.safeParse({ version: 2 }).success, false);
});
test("filtros distinguem datas e vouchers cancelados", () => {
  const { booking, voucher } = prepareBooking(
    {
      ...emptyDraft(),
      operationId: randomUUID(),
      trailId: "umbuzeiro",
      payingGuests: 1,
      guideFee: "0,00",
      date: "2026-12-15",
      time: "08:00",
      contactName: "Carlos Rafael",
      phone: "75999999999",
      meetingPoint: "Ponto de encontro",
      guestNames: "Carlos Rafael",
    },
    "guide-local",
    trails,
    restaurants,
    randomUUID,
    Date.parse("2026-11-22T12:00:00Z"),
  );
  assert.equal(
    filterBookings(
      [booking],
      [voucher],
      "CARLOS",
      "upcoming",
      Date.parse("2026-12-14"),
    ).length,
    1,
  );
  assert.equal(
    filterBookings([booking], [voucher], "", "past", Date.parse("2026-12-16"))
      .length,
    1,
  );
  const cancelled = { ...voucher, status: "cancelled" as const };
  assert.equal(
    filterBookings([booking], [cancelled], "", "upcoming", 0).length,
    0,
  );
  assert.equal(
    filterBookings([booking], [cancelled], "", "cancelled", 0).length,
    1,
  );
  assert.equal(
    filterBookings([booking], [voucher], "inexistente", "all", 0).length,
    0,
  );
});
