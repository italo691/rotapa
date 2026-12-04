import { useRef, useState } from "react";
import { router } from "expo-router";
import type { Booking, Voucher } from "@/domain/models";
import { useAppStore, errorMessage } from "@/store/useAppStore";
import { Button } from "./ui";
import { confirmAction } from "./confirm";
import { notify } from "./notify";
export function ReservationActions({ booking, voucher }: { booking: Booking; voucher: Voucher | undefined }) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await action(); }
    catch (error) { notify("Não foi possível concluir", errorMessage(error)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <>
    {booking.status === "confirmed" && voucher?.status === "issued" ? <Button
      title="Editar reserva / passeio" variant="outline" disabled={busy}
      onPress={() => confirmAction("Editar reserva?", "O rascunho atual será substituído. Você poderá alterar passeio, data, pessoas e alimentação antes de salvar. Se o total mudar, o pagamento precisará de nova conferência.", () => {
        void run(async () => {
          await useAppStore.getState().startBookingEdit(booking.id);
          router.navigate("/(tabs)/create-combo");
        });
      })}
    /> : null}
    <Button
      title={booking.status === "cancelled" ? "Excluir reserva do aparelho" : "Cancelar e excluir reserva"}
      variant="danger" disabled={busy}
      onPress={() => confirmAction("Excluir definitivamente?", "A reserva e seu voucher sairão da lista, da agenda, do financeiro e do histórico deste aparelho. Não será possível desfazer. PDFs ou backups já exportados continuam existindo. Nenhum pagamento será estornado pelo app.", () => {
        void run(async () => {
          await useAppStore.getState().deleteBooking(booking.id);
          router.replace("/(tabs)/bookings");
          notify("Reserva excluída", "A reserva e o voucher foram removidos do armazenamento local.");
        });
      }, true)}
    />
  </>;
}
