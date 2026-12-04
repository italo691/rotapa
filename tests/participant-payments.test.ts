import { test } from 'node:test';
import assert from 'node:assert/strict';
import { participantPayments, receivedCents, registerParticipant, confirmFullPayment } from '../src/domain/payments';
import { financialSummary } from '../src/domain/agenda';
import type { Booking } from '../src/domain/models';
const booking = (payment: Booking['payment'] = 'unpaid') => ({ guests: ['Ana','Ana','Carlos'], pricing: { totalCents: 10000 }, payment, status: 'confirmed', revision: 1, settlement: 'not_applicable', settlementCents: 0 } as Booking);
test('rateio exato, nomes repetidos, bloqueio e recebimento progressivo', () => {
  const b = booking();
  assert.deepEqual(participantPayments(b).map(p => p.dueCents), [3334,3333,3333]);
  assert.throws(() => confirmFullPayment(b));
  registerParticipant(b,0,1);
  assert.equal(b.payment,'partial'); assert.equal(receivedCents(b),3334);
  assert.equal(financialSummary([b]).receivable,6666);
  assert.throws(() => registerParticipant(b,1,1));
  registerParticipant(b,0,2); assert.equal(receivedCents(b),3334);
  registerParticipant(b,1,2); assert.throws(() => confirmFullPayment(b));
  registerParticipant(b,2,3); assert.equal(b.payment,'paid'); confirmFullPayment(b);
  assert.equal(financialSummary([b]).received,10000);
});
test('legado pago e cancelamento parcial', () => {
  assert.equal(receivedCents(booking('paid')),10000);
  const b = booking(); registerParticipant(b,1,1); b.status='cancelled';
  assert.equal(financialSummary([b]).received,0);
  assert.equal(financialSummary([b]).cancelledReceived,3333);
  assert.throws(() => registerParticipant(b,2,2));
});
