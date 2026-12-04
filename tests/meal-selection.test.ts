import test from "node:test";
import assert from "node:assert/strict";
import { emptyDraft, type PartnerRestaurant } from "../src/domain/models";
import { restaurants, trails } from "../src/mocks/tourism.mock";
import { selectRestaurant, setMealEnabled } from "../src/domain/meal-selection";
import { calculateCombo, prepareBooking } from "../src/domain/combo";
import { randomUUID } from "node:crypto";
import { createRepository } from "../src/data/repository";

function draft() {
  return {...emptyDraft(),operationId:randomUUID(),trailId:"umbuzeiro",payingGuests:4,
    guideIncluded:true,guideFee:"0,00",negotiatedPrice:"80,00",priceMode:"person" as const,
    date:"2099-11-28",time:"08:00",contactName:"Grupo de teste",phone:"75900000000",
    guestNames:"Ana\nBia\nCaio\nDavi",meetingPoint:"Encontro de teste"};
}

test("selecionar restaurante com menu fixo permite calcular e salvar reserva",async()=>{
  const selected=selectRestaurant(draft(),"centro",restaurants);
  assert.equal(selected.menuId,"regional");
  const pricing=calculateCombo(selected,trails,restaurants).pricing;
  assert.equal(pricing.mealSubtotalCents,18000);
  assert.equal(pricing.discountCents,1800);
  assert.equal(pricing.totalCents,48200);
  let raw:string|null=null;
  const storage={getItem:async()=>raw,setItem:async(_key:string,value:string)=>{raw=value;}};
  const repository=createRepository(storage);
  const prepared=prepareBooking(selected,"guide-local",trails,restaurants,randomUUID);
  await repository.save(prepared.booking,prepared.voucher);
  const reopened=await createRepository(storage).read();
  assert.equal(reopened.bookings[0]?.contractedPackage.meal?.menu.id,"regional");
  assert.equal(reopened.bookings[0]?.pricing.totalCents,48200);
});

test("tocar novamente no parceiro preserva menu e preço; trocar parceiro substitui o menu",()=>{
  const selected=selectRestaurant(draft(),"centro",restaurants);
  assert.deepEqual(selectRestaurant(selected,"centro",restaurants),selected);
  const changed=selectRestaurant(selected,"ilha",restaurants);
  assert.equal(changed.menuId,"peixe");
  assert.equal(changed.trailId,selected.trailId);
  assert.equal(changed.guestNames,selected.guestNames);
  assert.equal(calculateCombo(changed,trails,restaurants).pricing.totalCents,54000);
});

test("desativar alimentação elimina menu, desconto e repasse do pacote preparado",()=>{
  const selected=selectRestaurant(draft(),"centro",restaurants);
  const off=setMealEnabled(selected,false);
  assert.equal(off.restaurantId,"");assert.equal(off.menuId,"");
  const prepared=prepareBooking(off,"guide-local",trails,restaurants,randomUUID);
  assert.equal(prepared.booking.pricing.totalCents,32000);
  assert.equal(prepared.booking.settlement,"not_applicable");
  assert.equal(prepared.booking.contractedPackage.meal,null);
});

test("restaurante com múltiplos menus exige escolha e não mistura menus de parceiros",()=>{
  const first=restaurants[0];assert.ok(first);
  const multiple:PartnerRestaurant={...first,menus:[...first.menus,{id:"vegetariano",name:"Vegetariano",includedItems:["Legumes"],pricePerPersonCents:3000}]};
  const partners=[multiple,...restaurants.slice(1)];
  const selected=selectRestaurant(draft(),"centro",partners);
  assert.equal(selected.menuId,"");
  assert.throws(()=>calculateCombo(selected,trails,partners));
  assert.equal(selectRestaurant({...selected,menuId:"vegetariano"},"centro",partners).menuId,"vegetariano");
  assert.throws(()=>selectRestaurant(draft(),"inexistente",partners));
  assert.throws(()=>selectRestaurant(draft(),"centro",[{...multiple,menus:[]}]));
});
