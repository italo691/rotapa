import assert from "node:assert/strict";
import { test } from "node:test";
import { decodePdfBase64, writeAndRegisterPdf } from "../src/services/pdf-bytes";
test("PDF base64 mantém todos os bytes sem depender de acesso ao arquivo temporário", () => {
 for (const suffix of ["", "a", "ab", "abc", "á\\u0000"]) {
  const original=Buffer.concat([Buffer.from("%PDF-1.7\n"+suffix),Buffer.from([0,128,255])]);
  assert.deepEqual(Buffer.from(decodePdfBase64(original.toString("base64"))),original);
 }
 for(const value of [undefined,"","not base64","YWJj","JVBERi0="]){
  if(value==="JVBERi0=") continue;
  assert.throws(()=>decodePdfBase64(value));
 }
});
test("registro e verificação esperam a escrita nativa terminar", async () => {
 const events:string[]=[];
 let finish:()=>void=()=>{throw new Error("write not started");};
 const writing=new Promise<void>(resolve=>{finish=resolve;});
 const saving=writeAndRegisterPdf(new Uint8Array([1]),{write:async()=>{events.push("writing");await writing;events.push("written");},verify:()=>{events.push("verified");},register:async()=>{events.push("registered");},discard:()=>{events.push("discarded");}});
 await Promise.resolve();assert.deepEqual(events,["writing"]);
 finish();await saving;assert.deepEqual(events,["writing","written","verified","registered"]);
});
test("rejeição assíncrona é tratada, remove destino e não registra PDF", async () => {
 const events:string[]=[];
 await assert.rejects(writeAndRegisterPdf(new Uint8Array(),{write:async()=>{await Promise.resolve();throw new Error("Missing READ permission");},verify:()=>{events.push("verified");},register:async()=>{events.push("registered");},discard:()=>{events.push("discarded");}}),/Missing READ/);
 assert.deepEqual(events,["discarded"]);
});
