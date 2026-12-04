import { z } from "zod";
import { normalizePhone } from "./phone";
import { pbkdf2Async } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
export const AUTH_KEY = "rotapa.local-account.v1";
const ITERATIONS = 600_000;
const accountSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(2).max(100),
  identifier: z.string().min(1).max(254),
  salt: z.string().regex(/^[0-9a-f]{32}$/),
  passwordHash: z.string().regex(/^[0-9a-f]{64}$/),
  recoveryHash: z.string().regex(/^[0-9a-f]{64}$/),
});
export type LocalAccount = z.infer<typeof accountSchema>;
export interface AuthStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}
export function normalizeIdentifier(input: string): string {
  const value = input.trim().toLowerCase();
  if (value.includes("@")) {
    if (!z.email().safeParse(value).success || value.length > 254)
      throw new Error("Informe um e-mail válido.");
    return value;
  }
  return normalizePhone(value);
}
function validPassword(password: string): void {
  if (password.length < 8 || password.length > 128)
    throw new Error("Use uma senha entre 8 e 128 caracteres.");
}
function equalHex(a: string, b: string): boolean {
  const left = hexToBytes(a),
    right = hexToBytes(b);
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1)
    difference |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return difference === 0;
}
export async function legacyPasswordHash(
  password: string,
  salt: string,
): Promise<string> {
  return bytesToHex(
    await pbkdf2Async(sha256, utf8ToBytes(password), hexToBytes(salt), {
      c: ITERATIONS,
      dkLen: 32,
      asyncTick: 10,
    }),
  );
}
function recoveryHash(code: string): string {
  return bytesToHex(sha256(utf8ToBytes(code.replace(/\s/g, "").toLowerCase())));
}
export type PasswordDeriver = (
  password: string,
  salt: string,
) => Promise<string>;
export function createLocalAuth(
  storage: AuthStorage,
  randomHex: (bytes: number) => string,
  passwordHash: PasswordDeriver = legacyPasswordHash,
) {
  let busy = false;
  async function read(): Promise<LocalAccount | null> {
    const raw = await storage.getItem(AUTH_KEY);
    if (raw === null) return null;
    try {
      return accountSchema.parse(JSON.parse(raw));
    } catch {
      throw new Error(
        "Não foi possível validar a conta local. Os dados foram preservados.",
      );
    }
  }
  async function exclusive<T>(action: () => Promise<T>): Promise<T> {
    if (busy)
      throw new Error("Há uma operação de conta em andamento. Aguarde.");
    busy = true;
    try {
      return await action();
    } finally {
      busy = false;
    }
  }
  return {
    read,
    register: (name: string, identifier: string, password: string) =>
      exclusive(async () => {
        if (await read())
          throw new Error(
            "Já existe uma conta neste aparelho. Entre ou use o código de recuperação.",
          );
        validPassword(password);
        const normalizedName = name.trim();
        if (normalizedName.length < 2 || normalizedName.length > 100)
          throw new Error("Informe um nome entre 2 e 100 caracteres.");
        const normalized = normalizeIdentifier(identifier),
          salt = randomHex(16),
          recoveryCode = randomHex(16);
        const account = accountSchema.parse({
          version: 1,
          name: normalizedName,
          identifier: normalized,
          salt,
          passwordHash: await passwordHash(password, salt),
          recoveryHash: recoveryHash(recoveryCode),
        });
        await storage.setItem(AUTH_KEY, JSON.stringify(account));
        return { account, recoveryCode };
      }),
    signIn: (identifier: string, password: string) =>
      exclusive(async () => {
        if (password.length > 128)
          throw new Error("E-mail/telefone ou senha incorretos.");
        const account = await read();
        if (!account) throw new Error("Cadastre sua conta local primeiro.");
        const normalized = normalizeIdentifier(identifier);
        const hash = await passwordHash(password, account.salt);
        if (
          normalized !== normalizeIdentifier(account.identifier) ||
          !equalHex(hash, account.passwordHash)
        )
          throw new Error("E-mail/telefone ou senha incorretos.");
        return account;
      }),
    resetPassword: (identifier: string, code: string, password: string) =>
      exclusive(async () => {
        validPassword(password);
        const account = await read();
        if (
          !account ||
          normalizeIdentifier(identifier) !== normalizeIdentifier(account.identifier) ||
          !equalHex(recoveryHash(code), account.recoveryHash)
        )
          throw new Error("Identificador ou código de recuperação inválido.");
        const salt = randomHex(16),
          recoveryCode = randomHex(16);
        const updated = accountSchema.parse({
          ...account,
          salt,
          passwordHash: await passwordHash(password, salt),
          recoveryHash: recoveryHash(recoveryCode),
        });
        await storage.setItem(AUTH_KEY, JSON.stringify(updated));
        return { account: updated, recoveryCode };
      }),
  };
}
