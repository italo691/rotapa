import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import type { Booking, Voucher } from "@/domain/models";
import { canPresent } from "@/domain/combo";
import { useAppStore } from "@/store/useAppStore";
import { pdfHtml } from "./pdf-html";
import { decodePdfBase64, writeAndRegisterPdf } from "./pdf-bytes";
export async function generatePdf(
  booking: Booking,
  voucher: Voucher,
  png?: string,
): Promise<string> {
  if (Platform.OS === "web")
    throw new Error("Geração de PDF disponível no aplicativo Android/iOS.");
  if (voucher.bookingId !== booking.id || !canPresent(booking, voucher))
    throw new Error("Voucher indisponível para emissão.");
  const result = await Print.printToFileAsync({
    html: pdfHtml(booking, voucher, png),
    base64: true,
    width: 595,
    height: 842,
  });
  const temporary = new File(result.uri);
  let saved: File | null = null;
  try {
    const directory = new Directory(Paths.document, "vouchers");
    directory.create({ idempotent: true, intermediates: true });
    saved = new File(directory, `voucher-${Crypto.randomUUID()}.pdf`);
    const destination = saved;
    await writeAndRegisterPdf(decodePdfBase64(result.base64), {
      write: async (bytes) => { await destination.write(bytes); },
      verify: () => { if (!destination.exists || destination.size === 0) throw new Error("O PDF gerado ficou vazio. Tente novamente."); },
      register: async () => { await useAppStore.getState().setPdf(voucher.id, destination.uri, voucher.revision, booking.revision); },
      discard: () => { if (destination.exists) destination.delete(); },
    });
    return destination.uri;
  } catch (error) {
    try { if (saved?.exists) saved.delete(); } catch { /* Preserve the original error. */ }
    throw error;
  } finally {
    try { if (temporary.exists) temporary.delete(); } catch { /* The saved document remains available. */ }
  }
}
export async function sharePdf(uri: string): Promise<void> {
  if (Platform.OS === "web")
    throw new Error(
      "Compartilhamento de PDF disponível no aplicativo Android/iOS.",
    );
  if (!new File(uri).exists)
    throw new Error("PDF não encontrado. Gere o documento novamente.");
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Compartilhamento indisponível neste aparelho.");
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: "Compartilhar voucher",
  });
}
