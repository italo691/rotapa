import type { Draft } from "./models";
import { normalizePhone } from "./phone";
export interface ConfirmedContact { operationId: string; phone: string; participants?: { count: number; names: string }; }
export function confirmedContactDraft(draft: Draft, contact?: ConfirmedContact): Draft {
  if (!contact) return draft;
  if (contact.operationId !== draft.operationId) throw new Error("O rascunho mudou durante a conferência. Revise a reserva e tente novamente.");
  if (contact.participants && contact.participants.count !== draft.payingGuests)
    throw new Error("A quantidade de participantes mudou durante a conferência. Revise os nomes e salve novamente.");
  return { ...draft, phone: normalizePhone(contact.phone), guestNames: contact.participants?.names ?? draft.guestNames };
}
