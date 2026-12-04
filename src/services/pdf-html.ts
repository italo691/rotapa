import { paymentLabel } from "../domain/payments";
import { voucherQrSvg } from "./qr-vector";
import type { Booking, Voucher } from "../domain/models";
import { dateTime, money } from "../shared/format";
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return c;
    }
  });
}
export function pdfHtml(b: Booking, v: Voucher, png?: string): string {
  let qrMarkup:string;
  if (png !== undefined) {
    const clean=png.replace(/^data:image\/png;base64,/,"").replace(/\s/g,"");
    if (!clean.startsWith("iVBORw0KGgo") || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) throw new Error("Imagem do QR Code inválida.");
    qrMarkup=`<img src="data:image/png;base64,${clean}" alt="QR Code"/>`;
  } else qrMarkup=voucherQrSvg(v);
  const items = (values: string[]) =>
    values.map((value) => `<li>${escapeHtml(value)}</li>`).join("");
  const meal = b.contractedPackage.meal;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><style>
  @page{size:A4;margin:18mm}body{font:12pt Arial,sans-serif;color:#000;background:#fff;line-height:1.5;overflow-wrap:anywhere}h1{font-size:24pt}h2{font-size:17pt}.box{border:2px solid #000;border-radius:8px;padding:16px;margin:16px 0}.qr{text-align:center;break-inside:avoid}.qr img{width:260px;height:260px}.total{font-size:20pt;font-weight:bold}.note{font-size:10pt}
  </style></head><body><h1>RotaPA Guia</h1><p>Voucher demonstrativo — ${escapeHtml(v.code)}</p>
  <div class="box"><h2>${escapeHtml(b.contractedPackage.trail.name)}</h2><p>Data: ${escapeHtml(dateTime(b.startsAt))} — horário da Bahia</p><p>Encontro: ${escapeHtml(b.meetingPoint)}</p><p>Responsável: ${escapeHtml(b.contactName)}</p><p>Telefone: ${escapeHtml(b.phone)}</p><p>${b.guests.length} participantes:</p><ul>${items(b.guests)}</ul></div>
  <h2>O que foi contratado</h2><p>${escapeHtml(b.contractedPackage.trail.description)}</p><ul>${items(b.contractedPackage.trail.includedItems)}</ul>
  <h2>Alimentação</h2>${meal ? `<p>${escapeHtml(meal.restaurant.name)} — ${escapeHtml(meal.menu.name)}</p><ul>${items(meal.menu.includedItems)}</ul><p>${escapeHtml(meal.restaurant.clientBenefit.label)}</p><p>${escapeHtml(meal.restaurant.conditions)}</p>` : "<p>Não incluída.</p>"}
  <p>Fidelidade: ${b.contractedPackage.loyaltyEnabled ? "Adesão registrada" : "Sem adesão"}. Pontos pendentes: ${b.loyaltyPointsPending}.</p>
  <div class="box"><h2>Valores</h2><p>Cobrança: ${b.pricing.priceMode === "group" ? "valor fechado por grupo" : "por pessoa"}. Valor negociado nesta reserva: ${money(b.pricing.unitPriceCents ?? b.contractedPackage.trail.pricePerPersonCents)}</p><p>Passeio: ${money(b.pricing.trailSubtotalCents)}</p><p>Taxa do guia: ${money(b.pricing.guideFeeCents)}</p><p>Alimentação: ${money(b.pricing.mealSubtotalCents)}</p><p>Desconto: −${money(b.pricing.discountCents)}</p><p class="total">Total: ${money(b.pricing.totalCents)}</p><p>Pagamento: ${paymentLabel(b)}</p><p>Repasse: ${b.settlement === "paid" ? "Pago — registro manual local" : b.settlement === "to_invoice" ? "A faturar" : "Não se aplica"}${meal ? ` — ${money(b.settlementCents)}` : ""}</p></div>
  <div class="box qr"><h2>Identificação do voucher</h2>${qrMarkup}<p>${escapeHtml(v.code)}</p><p>Válido de ${escapeHtml(dateTime(v.validFrom))} até ${escapeHtml(dateTime(v.validUntil))}.</p></div>
  <p class="note">Emissão local, sem confirmação de servidor. Este QR identifica o voucher e não confirma utilização no restaurante. Dados financeiros correspondem ao registro local no momento da emissão deste PDF. Alterações e cancelamentos posteriores não atualizam cópias já enviadas.</p><p class="note">Preços, parceiros, benefícios e duração são fictícios para teste. Acesso aos atrativos deve ser confirmado.</p></body></html>`;
}
