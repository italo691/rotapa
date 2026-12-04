import { create } from "qrcode/lib/core/qrcode";
import type { Voucher } from "../domain/models";
import { qrPayload } from "../domain/combo";
export function voucherQrSvg(voucher:Voucher):string {
  const {modules}=create(qrPayload(voucher),{errorCorrectionLevel:"M"});
  const quiet=4, size=modules.size+quiet*2;
  let path="";
  for(let row=0;row<modules.size;row+=1)
    for(let column=0;column<modules.size;column+=1)
      if(modules.get(row,column)) path+=`M${column+quiet} ${row+quiet}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
