import { Platform } from "react-native";
import * as Crypto from "expo-crypto";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import {
  encryptBackup,
  decryptBackup,
  prepareRestoration,
  MAX_BACKUP_BYTES,
  type BackupPayload,
} from "@/domain/backup";
import { derivePassword } from "./password-engine";
import { repository } from "@/data/local";
import { useAppStore } from "@/store/useAppStore";
import { useProfileStore } from "@/store/useProfileStore";
import { catalogOf } from "@/domain/catalog";
import { emptyProfile } from "@/domain/profile";
export async function exportBackup(password: string): Promise<string> {
  const state = useAppStore.getState(),
    prefs = useProfileStore.getState();
  if (!state.ready || !prefs.ready || state.draftError)
    throw new Error(
      "Aguarde os dados e o rascunho serem salvos antes do backup.",
    );
  const database = await repository.read();
  database.preferences = prefs.data;
  database.catalog = catalogOf(database);
  database.vouchers = database.vouchers.map((v) => ({
    ...v,
    localPdfUri: null,
    localPdfRevision: undefined,
  }));
  const raw = await encryptBackup(
    database,
    password,
    (n) => Crypto.getRandomBytes(n),
    derivePassword,
  );
  const name = `rotapa-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.rotapa`;
  if (Platform.OS === "web") {
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return "Download solicitado ao navegador. Confira sua pasta de downloads.";
  }
  const dir = new Directory(Paths.document, "backups");
  dir.create({ idempotent: true, intermediates: true });
  const file = new File(dir, name);
  file.create();
  await file.write(raw);
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      dialogTitle: "Salvar cópia do backup RotaPA",
    });
  return "Arquivo protegido criado no aplicativo. Escolha um destino externo no compartilhamento para guardar uma cópia fora do aparelho.";
}
export async function chooseBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "*/*",
    copyToCacheDirectory: true,
    multiple: false,
    base64: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) throw new Error("Arquivo não encontrado.");
  if ((asset.size ?? 0) > MAX_BACKUP_BYTES)
    throw new Error("Arquivo maior que 12 MiB.");
  if (Platform.OS === "web") {
    if (!asset.file) throw new Error("Não foi possível abrir o arquivo.");
    if (asset.file.size > MAX_BACKUP_BYTES)
      throw new Error("Arquivo maior que 12 MiB.");
    return asset.file.text();
  }
  const file = new File(asset.uri);
  try {
    if (file.size > MAX_BACKUP_BYTES)
      throw new Error("Arquivo maior que 12 MiB.");
    return await file.text();
  } finally {
    try {
      file.delete();
    } catch {
      /* Limpeza de cópia temporária não impede leitura. */
    }
  }
}
export function previewBackup(
  raw: string,
  password: string,
): Promise<BackupPayload> {
  return decryptBackup(raw, password, derivePassword);
}
export async function restoreBackup(payload: BackupPayload): Promise<void> {
  const data = await repository.replace(prepareRestoration(payload));
  useAppStore.setState({
    phoneSession: useAppStore.getState().phoneSession + 1,
    data,
    ready: true,
    bootError: null,
    draftError: null,
  });
  useProfileStore.setState({
    data: data.preferences ?? emptyProfile(),
    ready: true,
    error: null,
  });
}
