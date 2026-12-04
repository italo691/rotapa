import assert from "node:assert/strict";
import { test } from "node:test";
import { createPhoneCommit } from "../src/domain/phone-commit";
import { normalizePhone } from "../src/domain/phone";
test("salvar espera o texto final do teclado, mesmo que o evento anterior tenha 13 dígitos", async () => {
 const editor=createPhoneCommit("7599999123499");
 let blurred=false; const pending=editor.commit(true,()=>{blurred=true;});
 assert.equal(blurred,true);
 editor.ended("(75) 99999-1234");
 const phone=normalizePhone(await pending);assert.equal(phone,"75999991234");assert.equal(phone.length,11);
});
test("teclado desfocado usa a última edição, não o valor inicial",async()=>{
 const editor=createPhoneCommit("7599999123499");editor.changed("75999991234");
 assert.equal(await editor.commit(false,()=>assert.fail()),"75999991234");
});
test("colagem com marcações invisíveis conserva dígitos e rejeita números incompletos",()=>{
 assert.equal(normalizePhone("\u202a+55 (75) 99999-1234\u202c"),"75999991234");
 assert.equal(normalizePhone("75\u200e99999-1234"),"75999991234");
 assert.throws(()=>normalizePhone("7599999123499"));assert.throws(()=>normalizePhone("759999"));
});
test("evento de fim de edição síncrono também confirma o telefone",async()=>{
 const editor=createPhoneCommit("");
 assert.equal(await editor.commit(true,()=>editor.ended("75999991234")),"75999991234");
});
test("teclado sem resposta libera o salvamento com erro e permite tentar novamente",async()=>{
 const editor=createPhoneCommit("",10);
 await assert.rejects(editor.commit(true,()=>undefined),/teclado/);
 editor.changed("75999991234");assert.equal(await editor.commit(false,()=>undefined),"75999991234");
});
test("sair da tela cancela a confirmação pendente",async()=>{
 const editor=createPhoneCommit("");const result=editor.commit(true,()=>undefined);editor.dispose();
 await assert.rejects(result,/encerrada/);
});
import { confirmedContactDraft } from "../src/domain/reservation-contact";
import { emptyDraft } from "../src/domain/models";
import { prepareBooking } from "../src/domain/combo";
import { trails, restaurants } from "../src/mocks/tourism.mock";
import { createRepository } from "../src/data/repository";
import { randomUUID } from "node:crypto";
test("reserva persiste o telefone confirmado de 11 dígitos mesmo com 13 no rascunho anterior",async()=>{
 const draft={...emptyDraft(),operationId:randomUUID(),phone:"7599999123499",trailId:"umbuzeiro",date:"2099-12-01",time:"08:00",contactName:"Responsável de teste",meetingPoint:"Ponto de teste",guestNames:"Participante"};
 const current=confirmedContactDraft(draft,{operationId:draft.operationId,phone:"(75) 99999-1234"});
 const pair=prepareBooking(current,"guide-local",trails,restaurants,randomUUID);
 let raw:string|null=null;
 const repo=createRepository({getItem:async()=>raw,setItem:async(_key,value)=>{raw=value;}});
 await repo.save(pair.booking,pair.voucher);
 assert.equal((await repo.read()).bookings[0]?.phone,"75999991234");
 assert.equal(draft.phone,"7599999123499");
});
test("confirmação de telefone de outro rascunho não cria uma reserva",()=>{
 assert.throws(()=>confirmedContactDraft({...emptyDraft(),operationId:"novo"},{operationId:"antigo",phone:"75999991234"}),/rascunho mudou/);
});
