const DDDS = new Set("11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(" "));
export function normalizePhone(input: string): string {
  const value = input.normalize("NFKC").replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").replace(/[‐‑‒–—−]/g, "-").trim();
  if (!value) throw new Error("Informe o telefone de contato.");
  if (!/^[+\d\s().-]+$/.test(value) || (value.includes("+") && (!/^\+55/.test(value) || value.slice(1).includes("+"))))
    throw new Error("Use um telefone brasileiro, com DDD. Exemplo: (75) 99999-9999.");
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0055")) digits = digits.slice(4);
  else if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) digits = digits.slice(2);
  if ((digits.length === 11 || digits.length === 12) && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length !== 10 && digits.length !== 11)
    throw new Error(`Telefone incompleto ou longo demais: informe DDD + 8 dígitos (fixo) ou 9 dígitos (celular). Foram identificados ${digits.length} dígitos nacionais.`);
  if (!DDDS.has(digits.slice(0, 2))) throw new Error("O DDD informado não é válido. Em Paulo Afonso, utilize 75.");
  if (!(digits.length === 11 ? /^9\d{8}$/ : /^[2-5]\d{7}$/).test(digits.slice(2)))
    throw new Error("Confira o número: celular tem 9 dígitos e começa com 9; fixo tem 8 e começa com 2, 3, 4 ou 5.");
  return digits;
}
