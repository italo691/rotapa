import type { Booking, Voucher } from "./models";
export type BookingFilter = "all" | "upcoming" | "past" | "cancelled";
export function filterBookings(
  bookings: readonly Booking[],
  vouchers: readonly Voucher[],
  query: string,
  filter: BookingFilter,
  now: number,
): Booking[] {
  const normalized = query.trim().toLocaleLowerCase("pt-BR");
  return bookings
    .filter((b) => {
      const cancelled =
        b.status === "cancelled" ||
        vouchers.some((v) => v.bookingId === b.id && v.status === "cancelled");
      const matches = `${b.contactName} ${b.contractedPackage.trail.name}`
        .toLocaleLowerCase("pt-BR")
        .includes(normalized);
      return (
        matches &&
        ((filter === "all" && !cancelled) ||
          (filter === "cancelled"
            ? cancelled
            : !cancelled &&
              (filter === "upcoming"
                ? Date.parse(b.startsAt) >= now
                : Date.parse(b.startsAt) < now)))
      );
    })
    .sort((a, b) =>
      filter === "upcoming"
        ? a.startsAt.localeCompare(b.startsAt)
        : b.startsAt.localeCompare(a.startsAt),
    );
}
