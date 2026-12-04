import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID, randomBytes } from "node:crypto";
import { normalizePhone } from "../src/domain/phone";
import { normalizeIdentifier, createLocalAuth } from "../src/domain/auth";
import { coverPhotoSchema } from "../src/domain/photo";
import { createRepository } from "../src/data/repository";
import { emptyDatabase, emptyDraft } from "../src/domain/models";
import { trails, restaurants } from "../src/mocks/tourism.mock";
import { prepareBooking } from "../src/domain/combo";
import { encryptBackup, decryptBackup, prepareRestoration } from "../src/domain/backup";
const jpeg = "data:image/jpeg;base64,/9j/2Q==";
test("telefone com DDD aceita máscara, pontos, código do país e prefixo zero", () => {
  for (const value of ["75999999999", "(75) 99999-9999", "+55 (75) 99999-9999", "55 75 99999.9999", "0055 75 99999-9999", "075999999999", "  (75) 99999-9999  "]) {
    assert.equal(normalizePhone(value), "75999999999");
    assert.equal(normalizeIdentifier(value), "75999999999");
  }
  assert.equal(normalizePhone("(75) 3281-1234"), "7532811234");
  assert.equal(normalizePhone("(55) 99999-9999"), "55999999999");
});
test("telefone inválido informa o problema sem sugerir DDD ausente quando presente", () => {
  assert.throws(() => normalizePhone("759999"), /incompleto/);
  assert.throws(() => normalizePhone("00999999999"), /DDD/);
  for (const value of ["", "abc75999999999", "+1 75999999999", "75123456789", "75999999999999"]) assert.throws(() => normalizePhone(value));
});
test("login preserva conta antiga com código 55 no identificador", async () => {
  let raw: string | null = null;
  const auth = createLocalAuth({ getItem: async () => raw, setItem: async (_key, value) => {raw = value;} }, n => randomBytes(n).toString("hex"), async () => "ab".repeat(32));
  await auth.register("Guia", "75999999999", "Senha1234");
  const account = JSON.parse(raw ?? "{}"); account.identifier = "5575999999999"; raw = JSON.stringify(account);
  assert.equal((await auth.signIn("(75) 99999-9999", "Senha1234")).name, "Guia");
});
test("foto salva, reabre, substitui e remove sem depender da galeria", async () => {
 let raw: string | null = null;
 const repo = createRepository({getItem:async()=>raw,setItem:async(_key,value)=>{raw=value;}});
 await repo.update(db => {db.catalog = trails.map(t => ({...t, coverPhoto:jpeg}));});
 assert.equal((await repo.read()).catalog?.[0]?.coverPhoto, jpeg);
 await repo.update(db => {const t=db.catalog?.[0]; if(t)t.coverPhoto=undefined;});
 assert.equal((await repo.read()).catalog?.[0]?.coverPhoto, undefined);
 assert.equal((await repo.read()).catalog?.[1]?.coverPhoto, jpeg);
});
test("foto é validada e não é multiplicada nas reservas", () => {
 assert.throws(()=>coverPhotoSchema.parse("https://example.com/photo.jpg"));
 assert.throws(()=>coverPhotoSchema.parse("data:image/svg+xml,<script/>"));
 const catalog=trails.map(t=>({...t,coverPhoto:jpeg}));
 const pair=prepareBooking({...emptyDraft(),operationId:randomUUID(),trailId:"umbuzeiro",date:"2099-11-28",time:"08:00",contactName:"Guia",phone:"+55 (75) 99999-9999",meetingPoint:"Centro",guestNames:"Pessoa"},"guide-local",catalog,restaurants,randomUUID);
 assert.equal(pair.booking.phone,"75999999999");
 assert.equal(pair.booking.contractedPackage.trail.coverPhoto,undefined);
 assert.equal(catalog[0]?.coverPhoto,jpeg);
});
test("backup criptografado restaura a capa em outro banco", async () => {
 const db=emptyDatabase(); db.catalog=trails.map(t=>({...t,coverPhoto:jpeg}));
 const derive=async()=>"ab".repeat(32);
 const raw=await encryptBackup(db,"SenhaBackup123",n=>randomBytes(n),derive);
 assert.ok(!raw.includes(jpeg));
 const restored=prepareRestoration(await decryptBackup(raw,"SenhaBackup123",derive));
 assert.equal(restored.catalog?.[0]?.coverPhoto,jpeg);
});
test("limite de capas recusa gravação sem apagar os dados anteriores", async () => {
 let raw: string | null = null;
 const repo = createRepository({getItem:async()=>raw,setItem:async(_key,value)=>{raw=value;}});
 await repo.update(db => {db.catalog=trails;});
 const before=raw;
 await assert.rejects(repo.update(db=>{db.catalog=Array.from({length:6},(_,i)=>({...trails[0]!,id:`photo-${i}`,coverPhoto:`data:image/jpeg;base64,/9j/${"A".repeat(159996)}`}));}), /espaço reservado/);
 assert.equal(raw,before);
});
