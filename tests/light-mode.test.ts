import { test } from "node:test";
import assert from "node:assert/strict";
import { keepLightMode } from "../src/domain/light-mode";
test("modo claro é aplicado na abertura, mudança noturna e retorno ao app", () => {
 let applies=0;
 let appearance:(value:string|null)=>void=()=>undefined;
 let foreground:()=>void=()=>undefined;
 let removed=0;
 const stop=keepLightMode({apply:()=>{applies+=1;},observeAppearance:listener=>{appearance=listener;return()=>{removed+=1;};},observeForeground:listener=>{foreground=listener;return()=>{removed+=1;};}});
 assert.equal(applies,1);
 appearance("dark");assert.equal(applies,2);
 appearance("light");assert.equal(applies,2);
 foreground();assert.equal(applies,3);
 stop();assert.equal(removed,2);
 appearance("dark");foreground();assert.equal(applies,3);
});
test("evento de aparência clara causado pela correção não cria um ciclo", () => {
 let applies=0;
 let appearance:(value:string|null)=>void=()=>undefined;
 const stop=keepLightMode({apply:()=>{applies+=1;appearance("light");},observeAppearance:listener=>{appearance=listener;return()=>undefined;},observeForeground:()=>()=>undefined});
 appearance("dark");assert.equal(applies,2);stop();
});
