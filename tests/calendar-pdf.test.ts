import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {weekDays,weekStart,addDays} from "../src/domain/calendar";
import {emptyDraft} from "../src/domain/models";
import {prepareBooking} from "../src/domain/combo";
import {trails,restaurants} from "../src/mocks/tourism.mock";
import {pdfHtml} from "../src/services/pdf-html";
import {voucherQrSvg} from "../src/services/qr-vector";

test("semana de segunda a domingo permanece estável ao selecionar dias",()=>{
 const days=weekDays("2026-11-23");
 assert.equal(days[0],"2026-11-23");assert.equal(days[6],"2026-11-29");
 for(const day of days)assert.deepEqual(weekDays(day),days);
 assert.equal(weekStart("2026-11-29"),"2026-11-23");
});
test("agenda atravessa mês, ano e fevereiro bissexto sem perder dias",()=>{
 assert.deepEqual(weekDays("2027-01-01"),["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"]);
 assert.equal(addDays("2028-02-28",1),"2028-02-29");assert.equal(addDays("2028-02-29",1),"2028-03-01");
 assert.throws(()=>weekDays("2026-02-30"));
});
test("documento do voucher gera QR vetorial sem ref de tela ou PNG",()=>{
 const pair=prepareBooking({...emptyDraft(),operationId:randomUUID(),trailId:"umbuzeiro",date:"2099-11-28",time:"08:00",contactName:'Teste <script>alert(1)</script>',phone:"75900000000",meetingPoint:"Encontro",guestNames:"Teste"},"guide-local",trails,restaurants,randomUUID);
 const svg=voucherQrSvg(pair.voucher);
 assert.match(svg,/<svg/);assert.match(svg,/shape-rendering="crispEdges"/);
 assert.match(svg,/<path d="M/);assert.ok(!svg.includes(pair.booking.contactName));
 const html=pdfHtml(pair.booking,pair.voucher);
 assert.ok(html.includes(svg));assert.ok(html.includes("&lt;script&gt;"));assert.ok(!html.includes("<script>"));assert.ok(!html.includes("src=\"http"));
});

test("leitor independente decodifica o QR vetorial incluído no PDF",async()=>{
 const jsQR=(await import("jsqr")).default;
 const {voucher}=prepareBooking({...emptyDraft(),operationId:randomUUID(),trailId:"umbuzeiro",date:"2099-11-28",time:"08:00",contactName:"Teste",phone:"75900000000",meetingPoint:"Encontro",guestNames:"Teste"},"guide-local",trails,restaurants,randomUUID);
 const svg=voucherQrSvg(voucher);
 const dimension=Number(/viewBox="0 0 (\d+) /.exec(svg)?.[1]);
 assert.ok(Number.isInteger(dimension)&&dimension>0);
 const scale=6, width=dimension*scale;
 const rgba=new Uint8ClampedArray(width*width*4);rgba.fill(255);
 for(const match of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
  const x=Number(match[1])*scale,y=Number(match[2])*scale;
  for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){
   const index=((y+dy)*width+x+dx)*4;
   rgba[index]=0;rgba[index+1]=0;rgba[index+2]=0;
  }
 }
 const decoded=jsQR(rgba,width,width);
 assert.ok(decoded,"QR deve ser reconhecido por um leitor independente");
 assert.deepEqual(JSON.parse(decoded.data),{schemaVersion:1,kind:"rotapa-voucher",voucherId:voucher.id,token:voucher.token});
});
