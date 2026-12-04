import { registerParticipant, confirmFullPayment } from "@/domain/payments";
import { isCancelled } from "@/domain/agenda";
import { partnersForDraft, savePartner as savePartnerInDb, removePartner as removePartnerInDb } from "@/domain/partner-catalog";
import { catalogForDraft, draftForBooking, reviseBooking, cancelBooking as cancelBookingInDb, deleteBooking as deleteBookingInDb } from "@/domain/booking-management";
import type { PartnerRestaurant } from "@/domain/models";
import { createSingleFlight } from "@/domain/single-flight";
import { confirmedContactDraft, type ConfirmedContact } from "@/domain/reservation-contact";
import { create } from "zustand";
import * as Crypto from "expo-crypto";
import {
  emptyDatabase,
  emptyDraft,
  type Database,
  type Draft,
  type Guide,
  type Trail,
  trailSchema,
} from "@/domain/models";
import { prepareBooking } from "@/domain/combo";
import { catalogOf } from "@/domain/catalog";
import { repository } from "@/data/local";
export const errorMessage = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação.";
interface AppState {
  savePartner: (partner: PartnerRestaurant) => Promise<void>;
  removePartner: (id: string) => Promise<void>;
  startBookingEdit: (id: string) => Promise<void>;
  cancelBooking: (id: string) => Promise<void>;
  deleteBooking: (id: string) => Promise<void>;
  phoneSession: number;
  saveTrail: (trail: Trail) => Promise<void>;
  archiveTrail: (id: string, archived: boolean) => Promise<void>;
  data: Database;
  ready: boolean;
  bootError: string | null;
  draftError: string | null;
  initialize: () => Promise<void>;
  patchDraft: (patch: Partial<Draft> | ((draft: Draft) => Partial<Draft>)) => void;
  resetDraft: () => Promise<void>;
  saveBooking: (contact?: ConfirmedContact) => Promise<string>;
  cancelVoucher: (id: string) => Promise<void>;
  saveGuide: (guide: Guide) => Promise<void>;
  recordPayment: (bookingId: string) => Promise<void>;
  recordParticipantPayment: (bookingId: string, index: number, revision: number) => Promise<void>;
  recordSettlement: (bookingId: string) => Promise<void>;
  setPdf: (
    voucherId: string,
    uri: string,
    expectedRevision: number,
    expectedBookingRevision?: number,
  ) => Promise<void>;
}
let initializing: Promise<void> | null = null;
const bookingFlight = createSingleFlight<string>();
export const useAppStore = create<AppState>((set, get) => ({
  phoneSession: 0,
  data: emptyDatabase(),
  ready: false,
  bootError: null,
  draftError: null,
  initialize: () => {
    if (get().ready) return Promise.resolve();
    if (initializing) return initializing;
    initializing = (async () => {
      try {
        const data = await repository.read();
        set({ data, ready: true, bootError: null });
      } catch (error) {
        set({ ready: false, bootError: errorMessage(error) });
      } finally {
        initializing = null;
      }
    })();
    return initializing;
  },
  patchDraft: (patch) => {
    if (!get().ready) return;
    const current = get().data.draft;
    const draft = { ...current, ...(typeof patch === "function" ? patch(current) : patch) };
    set((state) => ({ data: { ...state.data, draft } }));
    void repository
      .update((db) => {
        db.draft = draft;
      })
      .then(
        () => set({ draftError: null }),
        (error) =>
          set({
            draftError: `Rascunho em memória, mas não salvo: ${errorMessage(error)}`,
          }),
      );
  },
  resetDraft: async () => {
    const data = await repository.update((db) => {
      db.draft = { ...emptyDraft(), operationId: Crypto.randomUUID() };
    });
    set({ data, draftError: null });
  },
  saveBooking: (contact) => bookingFlight.run(async () => {
        if (!get().data.guide.active)
          throw new Error(
            "Ative seu status em Meu perfil antes de emitir reservas.",
          );
        const currentDraft = get().data.draft;
        const draft = confirmedContactDraft(currentDraft, contact);
        const prepared = prepareBooking(
          draft,
          get().data.guide.id,
          catalogForDraft(get().data),
          partnersForDraft(get().data),
          () => Crypto.randomUUID(),
        );
        const data = draft.editingBookingId
          ? await repository.update(db => {
              reviseBooking(db, draft.editingBookingId ?? "", draft.editingRevision ?? -1, prepared);
              if (db.draft.operationId === draft.operationId) db.draft = { ...db.draft, editingBookingId: undefined, editingRevision: undefined };
            })
          : await repository.save(prepared.booking, prepared.voucher);
        const saved = data.bookings.find(
          (b) => b.operationId === draft.operationId,
        );
        if (!saved)
          throw new Error("Não foi possível localizar a reserva salva.");
        set((state) => ({
          data: { ...data, draft: { ...state.data.draft, editingBookingId: undefined, editingRevision: undefined } },
          draftError: null,
        }));
        return saved.id;
  }),
  savePartner: async (partner) => {
    const data = await repository.update(db => savePartnerInDb(db, partner));
    set(state => ({ data: { ...data, draft: state.data.draft } }));
  },
  removePartner: async (id) => {
    const data = await repository.update(db => removePartnerInDb(db, id));
    set(state => ({ data: { ...data, draft: state.data.draft.restaurantId === id && !state.data.draft.editingBookingId
      ? { ...state.data.draft, mealEnabled: false, restaurantId: "", menuId: "", mealOverride: undefined } : state.data.draft } }));
  },
  startBookingEdit: async (id) => {
    const data = await repository.update(db => { db.draft = draftForBooking(db, id); });
    set(state => ({ data, phoneSession: state.phoneSession + 1, draftError: null }));
  },
  cancelBooking: async (id) => {
    const data = await repository.update(db => cancelBookingInDb(db, id));
    set(state => ({ data: { ...data, draft: state.data.draft } }));
  },
  deleteBooking: async (id) => {
    const operationId = Crypto.randomUUID();
    const data = await repository.update(db => deleteBookingInDb(db, id, operationId));
    set(state => {
      const old = state.data.bookings.find(booking => booking.id === id);
      const clear = state.data.draft.editingBookingId === id || state.data.draft.operationId === old?.operationId;
      return { data: { ...data, draft: clear ? { ...emptyDraft(), operationId } : state.data.draft }, phoneSession: state.phoneSession + (clear ? 1 : 0) };
    });
  },
  cancelVoucher: async (id) => {
    const data = await repository.cancelVoucher(id);
    set((state) => ({ data: { ...data, draft: state.data.draft } }));
  },
  saveGuide: async (guide) => {
    const data = await repository.update((db) => {
      db.guide = guide;
    });
    set((state) => ({ data: { ...data, draft: state.data.draft } }));
  },
  saveTrail: async (trail) => {
    const valid = trailSchema.parse(trail);
    const data = await repository.update((db) => {
      const list = catalogOf(db);
      db.catalog = list.some((t) => t.id === valid.id)
        ? list.map((t) => (t.id === valid.id ? valid : t))
        : [...list, valid];
    });
    set((state) => ({ data: { ...data, draft: state.data.draft } }));
  },
  archiveTrail: async (id, archived) => {
    const data = await repository.update((db) => {
      db.catalog = catalogOf(db).map((t) =>
        t.id === id ? { ...t, archived } : t,
      );
    });
    set((state) => ({ data: { ...data, draft: state.data.draft } }));
  },
  recordParticipantPayment: async (bookingId, index, revision) => {
    const data = await repository.update(db => {
      const b = db.bookings.find(item => item.id === bookingId);
      if (!b || isCancelled(b, db.vouchers)) throw new Error("Reserva indisponível.");
      registerParticipant(b, index, revision);
    });
    set(state => ({ data: { ...data, draft: state.data.draft } }));
  },
  recordPayment: async (bookingId) => {
    const data = await repository.update(db => {
      const b = db.bookings.find(item => item.id === bookingId);
      if (!b || isCancelled(b, db.vouchers)) throw new Error("Reserva indisponível.");
      confirmFullPayment(b);
    });
    set(state => ({ data: { ...data, draft: state.data.draft } }));
  },
  recordSettlement: async (bookingId) => {
    const data = await repository.update((db) => {
      const b = db.bookings.find((item) => item.id === bookingId);
      if (!b || b.settlement === "not_applicable")
        throw new Error("Não há repasse para esta reserva.");
      if (b.settlement === "paid") return;
      b.settlement = "paid";
      b.updatedAt = new Date().toISOString();
      b.revision += 1;
    });
    set((state) => ({ data: { ...data, draft: state.data.draft } }));
  },
  setPdf: async (voucherId, uri, expectedRevision, expectedBookingRevision) => {
    const data = await repository.update((db) => {
      const v = db.vouchers.find((item) => item.id === voucherId);
      const booking = v ? db.bookings.find((item)=>item.id === v.bookingId) : undefined;
      if (
        !v || !booking ||
        (expectedBookingRevision !== undefined && booking.revision !== expectedBookingRevision) ||
        v.status !== "issued" ||
        v.revision !== expectedRevision ||
        Date.now() >= Date.parse(v.validUntil)
      )
        throw new Error(
          "O voucher foi alterado ou expirou. Gere o PDF novamente.",
        );
      v.localPdfUri = uri;
      v.localPdfRevision = `${booking.revision}:${v.revision}`;
    });
    set((state) => ({ data: { ...data, draft: state.data.draft } }));
  },
}));
