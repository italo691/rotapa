import {
  databaseSchema,
  emptyDatabase,
  type Booking,
  type Database,
  type Voucher,
} from "../domain/models";
export interface StorageAdapter {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}
export const DATABASE_KEY = "@rotapa/consolidated/v1";
export function createRepository(storage: StorageAdapter) {
  let queue: Promise<void> = Promise.resolve();
  function serial<T>(operation: () => Promise<T>): Promise<T> {
    const result = queue.then(operation);
    queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  async function read(): Promise<Database> {
    const raw = await storage.getItem(DATABASE_KEY);
    if (raw === null) return emptyDatabase();
    try {
      return databaseSchema.parse(JSON.parse(raw));
    } catch {
      throw new Error(
        "Os dados locais não passaram na validação. Nada foi apagado. Preserve os dados e solicite suporte.",
      );
    }
  }
  function update(change: (database: Database) => void): Promise<Database> {
    return serial(async () => {
      const database = await read();
      change(database);
      const valid = databaseSchema.parse(database);
      const photoBytes = (valid.catalog ?? []).reduce((sum, trail) => sum + (trail.coverPhoto?.length ?? 0), 0);
      if (photoBytes > 900_000) throw new Error("O espaço reservado às capas está cheio. Remova ou substitua uma foto antes de adicionar outra. Os dados anteriores foram preservados.");
      await storage.setItem(DATABASE_KEY, JSON.stringify(valid));
      return valid;
    });
  }
  return {
    read: () => serial(read),
    update,
    replace: (value: Database): Promise<Database> =>
      serial(async () => {
        const valid = databaseSchema.parse(value);
        await storage.setItem(DATABASE_KEY, JSON.stringify(valid));
        return valid;
      }),
    save: (booking: Booking, voucher: Voucher): Promise<Database> =>
      update((database) => {
        const existing = database.bookings.find(
          (b) => b.operationId === booking.operationId,
        );
        if (existing) return;
        if (
          database.bookings.some((b) => b.id === booking.id) ||
          database.vouchers.some((v) => v.id === voucher.id)
        )
          throw new Error("Conflito de identificadores.");
        database.bookings.push(booking);
        database.vouchers.push(voucher);
      }),
    cancelVoucher: (id: string): Promise<Database> =>
      update((database) => {
        const voucher = database.vouchers.find((v) => v.id === id);
        if (!voucher) throw new Error("Voucher não encontrado.");
        if (voucher.status === "cancelled") return;
        if (voucher.status !== "issued")
          throw new Error("Este voucher não pode ser cancelado.");
        voucher.status = "cancelled";
        voucher.updatedAt = new Date().toISOString();
        voucher.revision += 1;
      }),
  };
}
