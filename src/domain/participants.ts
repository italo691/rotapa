import type { Draft } from "./models";
export function participantRows(text: string, count: number): string[] {
  const rows = text.split(/\r\n|\r|\n/);
  return Array.from({ length: count }, (_, index) => rows[index] ?? "");
}
export function changeParticipant(draft: Draft, index: number, value: string): Partial<Draft> {
  if (!Number.isInteger(index) || index < 0 || index >= draft.payingGuests) return {};
  const rows = participantRows(draft.guestNames, draft.payingGuests);
  rows[index] = value.replace(/[\r\n]+/g, " ");
  return { guestNames: rows.join("\n") };
}
export function resizeParticipants(draft: Draft, count: number): Partial<Draft> {
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error("Escolha de 1 a 100 pessoas pagantes.");
  return { payingGuests: count, guestNames: participantRows(draft.guestNames, count).join("\n") };
}
export function validateParticipants(text: string, count: number): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error("Escolha de 1 a 100 pessoas pagantes.");
  const raw = text.split(/\r\n|\r|\n/);
  const rows = participantRows(text, count).map(name => name.trim());
  const missing = rows.flatMap((name, index) => name ? [] : [index + 1]);
  if (missing.length) throw new Error(`Informe ${count} nome(s), um por participante. Falta preencher: ${missing.map(index => `Participante ${index}`).join(", ")}.`);
  if (raw.slice(count).some(name => name.trim())) throw new Error("Há mais nomes do que pessoas pagantes. Revise a quantidade de pessoas antes de salvar.");
  return rows;
}
