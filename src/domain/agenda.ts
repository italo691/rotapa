import { receivedCents } from "./payments";
import type { Booking, Voucher } from "./models";
export function isCancelled(
  booking: Booking,
  vouchers: readonly Voucher[],
): boolean {
  return (
    booking.status === "cancelled" ||
    vouchers.some((v) => v.bookingId === booking.id && v.status === "cancelled")
  );
}
export function endsAt(b: Booking): number {
  return (
    Date.parse(b.startsAt) + b.contractedPackage.trail.durationMinutes * 60000
  );
}
export function conflicts(
  bookings: readonly Booking[],
  vouchers: readonly Voucher[],
): [Booking, Booking][] {
  const active = bookings.filter(
    (b) => !isCancelled(b, vouchers) && b.status !== "completed",
  );
  const found: [Booking, Booking][] = [];
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i],
        b = active[j];
      if (
        a &&
        b &&
        Date.parse(a.startsAt) < endsAt(b) &&
        Date.parse(b.startsAt) < endsAt(a)
      )
        found.push([a, b]);
    }
  return found;
}
export function financialSummary(allBookings: readonly Booking[], vouchers: readonly Voucher[] = []) {
  const bookings = allBookings.filter(booking => !isCancelled(booking, vouchers));
  const cancelled = allBookings.filter(booking => isCancelled(booking, vouchers));
  const cancelledReceived = cancelled.reduce((sum, booking) => sum + receivedCents(booking), 0);
  const cancelledPaidSettlements = cancelled.filter(booking => booking.settlement === "paid").reduce((sum, booking) => sum + booking.settlementCents, 0);
  const total = bookings.reduce((n, b) => n + b.pricing.totalCents, 0);
  const received = bookings.reduce((n, b) => n + receivedCents(b), 0);
  const paidSettlements = bookings
    .filter((b) => b.settlement === "paid")
    .reduce((n, b) => n + b.settlementCents, 0);
  const pendingSettlements = bookings
    .filter((b) => b.settlement === "to_invoice")
    .reduce((n, b) => n + b.settlementCents, 0);
  return {
    cancelledReceived,
    cancelledPaidSettlements,
    total,
    received,
    receivable: total - received,
    paidSettlements,
    pendingSettlements,
    net: received - paidSettlements,
  };
}
