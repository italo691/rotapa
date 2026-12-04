import { z } from "zod";
import { gcm } from "@noble/ciphers/aes.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { databaseSchema, type Database } from "./models";
import type { PasswordDeriver } from "./auth";
export const MAX_BACKUP_BYTES = 12 * 1024 * 1024;
const MAX_PLAIN_BYTES = 5 * 1024 * 1024;
const envelopeSchema = z.object({
  format: z.literal("rotapa-encrypted-backup"),
  version: z.literal(1),
  kdf: z.literal("PBKDF2-SHA256-600000"),
  cipher: z.literal("AES-256-GCM"),
  salt: z.string().regex(/^[a-f0-9]{32}$/),
  nonce: z.string().regex(/^[a-f0-9]{24}$/),
  ciphertext: z
    .string()
    .min(32)
    .max(MAX_BACKUP_BYTES)
    .regex(/^(?:[a-f0-9]{2})+$/),
});
const payloadSchema = z.object({
  format: z.literal("rotapa-data"),
  version: z.literal(1),
  createdAt: z.string().datetime(),
  database: databaseSchema,
});
export type BackupPayload = z.infer<typeof payloadSchema>;
const AAD = utf8ToBytes("RotaPA backup v1; PBKDF2-SHA256-600000; AES-256-GCM");
function validatePassword(password: string) {
  if (password.length < 12 || password.length > 128)
    throw new Error(
      "Use uma senha de backup entre 12 e 128 caracteres. Guarde-a: não existe recuperação dessa senha.",
    );
}
export async function encryptBackup(
  database: Database,
  password: string,
  random: (length: number) => Uint8Array,
  derive: PasswordDeriver,
): Promise<string> {
  validatePassword(password);
  const plain = payloadSchema.parse({
    format: "rotapa-data",
    version: 1,
    createdAt: new Date().toISOString(),
    database,
  });
  const bytes = utf8ToBytes(JSON.stringify(plain));
  if (bytes.length > MAX_PLAIN_BYTES)
    throw new Error("O backup excede o limite de 5 MiB de dados.");
  const salt = random(16),
    nonce = random(12);
  if (salt.length !== 16 || nonce.length !== 12)
    throw new Error("Gerador aleatório indisponível.");
  const key = hexToBytes(await derive(password, bytesToHex(salt)));
  try {
    return JSON.stringify(
      envelopeSchema.parse({
        format: "rotapa-encrypted-backup",
        version: 1,
        kdf: "PBKDF2-SHA256-600000",
        cipher: "AES-256-GCM",
        salt: bytesToHex(salt),
        nonce: bytesToHex(nonce),
        ciphertext: bytesToHex(gcm(key, nonce, AAD).encrypt(bytes)),
      }),
    );
  } finally {
    key.fill(0);
    bytes.fill(0);
  }
}
export async function decryptBackup(
  raw: string,
  password: string,
  derive: PasswordDeriver,
): Promise<BackupPayload> {
  validatePassword(password);
  if (raw.length > MAX_BACKUP_BYTES)
    throw new Error("Arquivo maior que o limite permitido.");
  let envelope: z.infer<typeof envelopeSchema>;
  try {
    const parsed: unknown = JSON.parse(raw);
    envelope = envelopeSchema.parse(parsed);
  } catch {
    throw new Error("Arquivo de backup inválido ou versão não suportada.");
  }
  const key = hexToBytes(await derive(password, envelope.salt));
  let plain: Uint8Array;
  try {
    plain = gcm(key, hexToBytes(envelope.nonce), AAD).decrypt(
      hexToBytes(envelope.ciphertext),
    );
  } catch {
    throw new Error(
      "Senha incorreta ou arquivo alterado. Nenhum dado foi restaurado.",
    );
  } finally {
    key.fill(0);
  }
  try {
    if (plain.length > MAX_PLAIN_BYTES)
      throw new Error("Arquivo grande demais.");
    const parsed: unknown = JSON.parse(new TextDecoder().decode(plain));
    return payloadSchema.parse(parsed);
  } catch {
    throw new Error(
      "O conteúdo do backup é inválido. Nenhum dado foi restaurado.",
    );
  } finally {
    plain.fill(0);
  }
}
export function prepareRestoration(payload: BackupPayload): Database {
  const value = databaseSchema.parse(payload.database);
  value.vouchers = value.vouchers.map((v) => ({ ...v, localPdfUri: null, localPdfRevision: undefined }));
  return databaseSchema.parse(value);
}
