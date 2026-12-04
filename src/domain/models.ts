import { z } from "zod";
import { profileSchema } from "./profile";
import { coverPhotoSchema } from "./photo";
const id = z.string().min(1);
const text = z.string().trim().min(1);
const cents = z.number().int().min(0).max(100_000_000);
const iso = z.string().datetime({ offset: true });
export const areaSchema = z.enum(["centro", "ilha", "btn"]);
export const trailSchema = z.object({
  id,
  name: text,
  description: text,
  durationMinutes: z.number().int().min(1).max(1440),
  pricePerPersonCents: cents,
  includedItems: z.array(text),
  archived: z.boolean().optional(),
  priceOnRequest: z.boolean().optional(),
  suggestedMode: z.enum(["person", "group"]).optional(),
  suggestedGroupCents: cents.optional(),
  preparation: z.string().max(3000).optional(),
  meetingPoint: z.string().trim().max(300).optional(),
  recommendations: z.string().trim().max(3000).optional(),
  coverPhoto: coverPhotoSchema.optional(),
});
const clientBenefitSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("percentage"),
    label: text,
    percentage: z.number().min(0).max(100),
  }),
  z.object({ kind: z.literal("fixed"), label: text, amountCents: cents }),
  z.object({ kind: z.literal("item"), label: text }),
]);
const guideBenefitSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("meal"),
    label: text,
    minimumGuests: z.number().int().positive(),
  }),
  z.object({
    kind: z.literal("points"),
    label: text,
    pointsPerGuest: z.number().int().min(0).max(1000),
  }),
]);
export const menuSchema = z.object({
  id,
  name: text,
  includedItems: z.array(text),
  pricePerPersonCents: cents,
});
export const restaurantSchema = z.object({
  id,
  name: text,
  area: areaSchema,
  neighborhood: text,
  address: text,
  menus: z.array(menuSchema).min(1),
  clientBenefit: clientBenefitSchema,
  guideBenefit: guideBenefitSchema,
  conditions: text,
});
export const mealSchema = z.object({
  restaurant: restaurantSchema.omit({ menus: true }),
  menu: menuSchema,
});
export const guideSchema = z.object({
  id,
  name: text.max(100),
  active: z.boolean(),
  phone: z.string().trim().max(30).optional(),
  email: z.union([z.literal(""), z.email()]).optional(),
  specialties: z.string().trim().max(300).optional(),
  cadastur: z.string().trim().max(50).optional(),
  avatar: z.enum(["river", "sun", "trail"]).optional(),
});
export const draftSchema = z.object({
  operationId: z.string(),
  trailId: z.string(),
  payingGuests: z.number().int().min(1).max(100),
  guideFee: z.string().max(20),
  mealEnabled: z.boolean(),
  restaurantId: z.string(),
  menuId: z.string(),
  loyaltyEnabled: z.boolean(),
  date: z.string().max(10),
  time: z.string().max(5),
  contactName: z.string().max(100),
  phone: z.string().max(30),
  meetingPoint: z.string().max(300),
  guestNames: z.string().max(10000),
  priceMode: z.enum(["person", "group"]).optional(),
  negotiatedPrice: z.string().max(20).optional(),
  guideIncluded: z.boolean().optional(),
  mealOverride: mealSchema.optional(),
  mealItems: z.string().max(5000).optional(),
  mealPrice: z.string().max(20).optional(),
  mealName: z.string().max(100).optional(),
  editingBookingId: z.string().optional(),
  editingRevision: z.number().int().positive().optional(),
});
const pricingSchema = z.object({
  payingGuests: z.number().int().min(1).max(100),
  trailSubtotalCents: cents,
  guideFeeCents: cents,
  mealSubtotalCents: cents,
  discountCents: cents,
  totalCents: cents,
  priceMode: z.enum(["person", "group"]).optional(),
  unitPriceCents: cents.optional(),
});
export const bookingSchema = z
  .object({
    id,
    operationId: id,
    guideId: id,
    createdAt: iso,
    updatedAt: iso,
    startsAt: iso,
    meetingPoint: text,
    status: z.enum(["confirmed", "completed", "cancelled"]),
    contactName: text,
    phone: text,
    guests: z.array(text).min(1).max(100),
    contractedPackage: z.object({
      trail: trailSchema,
      meal: mealSchema.nullable(),
      loyaltyEnabled: z.boolean(),
    }),
    pricing: pricingSchema,
    payment: z.enum(["unpaid", "partial", "paid"]),
    participantPaid: z.array(z.boolean()).max(100).optional(),
    settlement: z.enum(["not_applicable", "to_invoice", "paid"]),
    settlementCents: cents,
    loyaltyPointsPending: z.number().int().min(0),
    syncStatus: z.literal("pending"),
    revision: z.number().int().positive(),
  })
  .superRefine((b, context) => {
    const p = b.pricing;
    if (b.participantPaid) {
      const base = Math.floor(p.totalCents / b.guests.length);
      const received = b.participantPaid.reduce((sum, paid, i) => sum + (paid ? base + (i < p.totalCents % b.guests.length ? 1 : 0) : 0), 0);
      const status = received === p.totalCents ? "paid" : received === 0 ? "unpaid" : "partial";
      if (b.participantPaid.length !== b.guests.length || b.payment !== status) context.addIssue({code: "custom", message: "Pagamentos individuais inconsistentes."});
    } else if (b.payment === "partial") context.addIssue({code: "custom", message: "Pagamentos individuais ausentes."});
    if (
      p.totalCents !==
        p.trailSubtotalCents +
          p.guideFeeCents +
          p.mealSubtotalCents -
          p.discountCents ||
      p.discountCents > p.mealSubtotalCents ||
      b.guests.length !== p.payingGuests ||
      p.trailSubtotalCents !==
        (p.priceMode
          ? (p.unitPriceCents ?? -1) *
            (p.priceMode === "person" ? p.payingGuests : 1)
          : b.contractedPackage.trail.pricePerPersonCents * p.payingGuests) ||
      p.mealSubtotalCents !==
        (b.contractedPackage.meal?.menu.pricePerPersonCents ?? 0) *
          p.payingGuests ||
      b.settlementCents !== p.mealSubtotalCents - p.discountCents ||
      (!b.contractedPackage.meal && b.settlement !== "not_applicable") ||
      (b.contractedPackage.meal && b.settlement === "not_applicable")
    ) {
      context.addIssue({
        code: "custom",
        message: "Valores ou participantes da reserva inconsistentes.",
      });
    }
  });
export const voucherSchema = z
  .object({
    id,
    bookingId: id,
    code: text,
    token: z.string().uuid(),
    createdAt: iso,
    updatedAt: iso,
    validFrom: iso,
    validUntil: iso,
    status: z.enum(["issued", "cancelled", "expired"]),
    localPdfUri: z.string().nullable(),
    localPdfRevision: z.string().optional(),
    syncStatus: z.literal("pending"),
    revision: z.number().int().positive(),
  })
  .refine(
    (v) => Date.parse(v.validUntil) > Date.parse(v.validFrom),
    "Validade inconsistente.",
  );
export const databaseSchema = z
  .object({
    schemaVersion: z.literal(1),
    catalog: z.array(trailSchema).optional(),
    partners: z.array(restaurantSchema).optional(),
    preferences: profileSchema.optional(),
    guide: guideSchema,
    draft: draftSchema,
    bookings: z.array(bookingSchema),
    vouchers: z.array(voucherSchema),
  })
  .superRefine((db, context) => {
    if (
      (db.partners && new Set(db.partners.map(p => p.id)).size !== db.partners.length) ||
      (db.catalog &&
        new Set(db.catalog.map((t) => t.id)).size !== db.catalog.length) ||
      new Set(db.bookings.map((b) => b.id)).size !== db.bookings.length ||
      new Set(db.bookings.map((b) => b.operationId)).size !==
        db.bookings.length ||
      new Set(db.vouchers.map((v) => v.id)).size !== db.vouchers.length ||
      new Set(db.vouchers.map((v) => v.bookingId)).size !==
        db.vouchers.length ||
      db.bookings.some((b) => !db.vouchers.some((v) => v.bookingId === b.id)) ||
      db.vouchers.some((v) => !db.bookings.some((b) => b.id === v.bookingId))
    ) {
      context.addIssue({
        code: "custom",
        message: "Relações entre reservas e vouchers inconsistentes.",
      });
    }
  });
export type Guide = z.infer<typeof guideSchema>;
export type Trail = z.infer<typeof trailSchema>;
export type PartnerRestaurant = z.infer<typeof restaurantSchema>;
export type Meal = z.infer<typeof mealSchema>;
export type Draft = z.infer<typeof draftSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type Voucher = z.infer<typeof voucherSchema>;
export type Database = z.infer<typeof databaseSchema>;
export interface ComboPackage {
  trail: Trail;
  meal: Meal | null;
  pricing: Booking["pricing"];
  loyaltyEnabled: boolean;
}
export const emptyDraft = (): Draft => ({
  operationId: "",
  trailId: "",
  payingGuests: 1,
  guideFee: "0,00",
  mealEnabled: false,
  restaurantId: "",
  menuId: "",
  loyaltyEnabled: false,
  date: "",
  time: "",
  contactName: "",
  phone: "",
  meetingPoint: "",
  guestNames: "",
});
export const emptyDatabase = (): Database => ({
  schemaVersion: 1,
  guide: { id: "guide-local", name: "Guia de demonstração", active: true },
  draft: emptyDraft(),
  bookings: [],
  vouchers: [],
});
