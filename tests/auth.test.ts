import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import {
  createLocalAuth,
  normalizeIdentifier,
  type AuthStorage,
} from "../src/domain/auth";

test("normaliza email e telefone com validação", () => {
  assert.equal(
    normalizeIdentifier(" Carlos@Example.com "),
    "carlos@example.com",
  );
  assert.equal(normalizeIdentifier("(75) 99999-9999"), "75999999999");
  assert.throws(() => normalizeIdentifier("abc"));
});

test("cadastro, login, recuperação e persistência usam hashes sem senha em texto", async () => {
  let raw: string | null = null;
  const storage: AuthStorage = {
    getItem: async () => raw,
    setItem: async (_key, value) => {
      raw = value;
    },
  };
  const auth = createLocalAuth(storage, (size) =>
    randomBytes(size).toString("hex"),
  );
  assert.equal(await auth.read(), null);
  const result = await auth.register(
    "Carlos Rafael",
    "carlos@example.com",
    "SenhaTeste123",
  );
  assert.ok(raw);
  assert.equal(String(raw).includes("SenhaTeste123"), false);
  assert.equal(String(raw).includes(result.recoveryCode), false);
  await assert.rejects(
    auth.register("Outro Guia", "outro@example.com", "OutraSenha123"),
    /Já existe/,
  );
  await assert.rejects(
    auth.signIn("carlos@example.com", "Incorreta123"),
    /incorretos/,
  );
  assert.equal(
    (await auth.signIn("carlos@example.com", "SenhaTeste123")).name,
    "Carlos Rafael",
  );
  await assert.rejects(
    auth.resetPassword("carlos@example.com", "incorreto", "NovaSenha123"),
    /inválido/,
  );
  const reset = await auth.resetPassword(
    "carlos@example.com",
    result.recoveryCode,
    "NovaSenha123",
  );
  assert.notEqual(reset.recoveryCode, result.recoveryCode);
  await assert.rejects(
    auth.resetPassword(
      "carlos@example.com",
      result.recoveryCode,
      "OutraSenha123",
    ),
    /inválido/,
  );
  await assert.rejects(
    auth.signIn("carlos@example.com", "SenhaTeste123"),
    /incorretos/,
  );
  const reopened = createLocalAuth(storage, (size) =>
    randomBytes(size).toString("hex"),
  );
  assert.equal(
    (await reopened.signIn("carlos@example.com", "NovaSenha123")).identifier,
    "carlos@example.com",
  );
});

test("credenciais corrompidas são preservadas", async () => {
  const raw = "corrompido";
  let writes = 0;
  const auth = createLocalAuth(
    {
      getItem: async () => raw,
      setItem: async () => {
        writes += 1;
      },
    },
    (size) => randomBytes(size).toString("hex"),
  );
  await assert.rejects(auth.read(), /preservados/);
  assert.equal(writes, 0);
});

test("falha no armazenamento não informa cadastro bem-sucedido", async () => {
  const auth = createLocalAuth(
    {
      getItem: async () => null,
      setItem: async () => {
        throw new Error("Falha de escrita");
      },
    },
    (size) => randomBytes(size).toString("hex"),
  );
  await assert.rejects(
    auth.register("Carlos", "carlos@example.com", "SenhaTeste123"),
    /Falha de escrita/,
  );
});
