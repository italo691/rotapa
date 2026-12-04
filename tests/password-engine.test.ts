import assert from "node:assert/strict";
import { test } from "node:test";
import { webcrypto, randomBytes } from "node:crypto";
import { runInNewContext } from "node:vm";
import { createLocalAuth, legacyPasswordHash, type AuthStorage } from "../src/domain/auth";
import { deriveWebPassword, PASSWORD_ENGINE_SCRIPT, PASSWORD_ITERATIONS } from "../src/domain/password-engine";

test("WebCrypto mantém o mesmo PBKDF2 de contas existentes, inclusive Unicode", async () => {
  const password = "Senhaá🔒123", salt = "0123456789abcdef0123456789abcdef";
  assert.equal(PASSWORD_ITERATIONS, 600000);
  assert.equal(await deriveWebPassword(password, salt), await legacyPasswordHash(password, salt));
});

test("conta criada no motor anterior entra no motor otimizado sem recriar", async () => {
  let raw: string | null = null;
  const storage: AuthStorage = { getItem: async () => raw, setItem: async (_key, value) => { raw = value; } };
  const random = (size: number) => randomBytes(size).toString("hex");
  await createLocalAuth(storage, random).register("Carlos", "carlos@example.com", "SenhaTeste123");
  const previous = raw;
  const account = await createLocalAuth(storage, random, deriveWebPassword).signIn("carlos@example.com", "SenhaTeste123");
  assert.equal(account.name, "Carlos");
  assert.equal(raw, previous);
});

test("script isolado do WebView usa o mesmo hash e informa falha sem WebCrypto", async () => {
  const messages: string[] = [];
  const windowValue: { crypto: typeof webcrypto; ReactNativeWebView: { postMessage: (data: string) => void }; __rotapaDerive?: (input: { id: string; password: string; salt: string }) => Promise<void> } = {
    crypto: webcrypto,
    ReactNativeWebView: { postMessage: data => messages.push(data) },
  };
  runInNewContext(PASSWORD_ENGINE_SCRIPT, { window: windowValue, TextEncoder, Uint8Array });
  const salt = "0123456789abcdef0123456789abcdef";
  await windowValue.__rotapaDerive?.({ id: "test", password: "SenhaTeste123", salt });
  const parsed: unknown = JSON.parse(messages[1] ?? "null");
  assert.ok(typeof parsed === "object" && parsed !== null && "hash" in parsed);
  if (typeof parsed === "object" && parsed !== null && "hash" in parsed) assert.equal(parsed.hash, await deriveWebPassword("SenhaTeste123", salt));
  const errors: string[] = [];
  runInNewContext(PASSWORD_ENGINE_SCRIPT, { window: { ReactNativeWebView: { postMessage: (data: string) => errors.push(data) } } });
  assert.ok(errors[0]?.includes("unavailable"));
});
