import type { Booking } from './models';
export function participantPayments(b: Booking) {
  const base = Math.floor(b.pricing.totalCents / b.guests.length);
  const remainder = b.pricing.totalCents % b.guests.length;
  return b.guests.map((name, index) => {
    const dueCents = base + (index < remainder ? 1 : 0);
    return { name, index, dueCents, paid: dueCents === 0 || (b.participantPaid?.[index] ?? (b.payment === 'paid')) };
  });
}
export function receivedCents(b: Booking) {
  return participantPayments(b).reduce((sum, p) => sum + (p.paid ? p.dueCents : 0), 0);
}
export function paymentStatus(b: Booking): Booking['payment'] {
  const received = receivedCents(b);
  return received === b.pricing.totalCents ? 'paid' : received === 0 ? 'unpaid' : 'partial';
}
export function paymentLabel(b: Booking) {
  return { paid: 'Totalmente paga', partial: 'Parcialmente paga', unpaid: 'Não paga' }[paymentStatus(b)];
}
export function registerParticipant(b: Booking, index: number, expectedRevision: number) {
  if (b.status === 'cancelled' || b.revision !== expectedRevision) throw new Error('Reserva alterada ou cancelada. Reabra os detalhes.');
  const rows = participantPayments(b);
  if (!Number.isInteger(index) || !rows[index]) throw new Error('Participante inválido.');
  if (rows[index].paid) return;
  b.participantPaid = rows.map(p => p.index === index || p.paid);
  b.payment = paymentStatus(b);
  b.revision += 1;
  b.updatedAt = new Date().toISOString();
}
export function confirmFullPayment(b: Booking) {
  if (b.status === 'cancelled' || participantPayments(b).some(p => !p.paid)) throw new Error('Existem participantes pendentes ou a reserva foi cancelada.');
}
