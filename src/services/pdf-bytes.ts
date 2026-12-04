const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function decodePdfBase64(encoded: string | undefined): Uint8Array {
  if (!encoded || encoded.length > 32 * 1024 * 1024 || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))
    throw new Error("O gerador não retornou um PDF válido. Tente gerar novamente.");
  const padding = encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0;
  const bytes = new Uint8Array(encoded.length / 4 * 3 - padding);
  let offset = 0;
  for (let i = 0; i < encoded.length; i += 4) {
    const a = ALPHABET.indexOf(encoded[i] ?? ""), b = ALPHABET.indexOf(encoded[i + 1] ?? "");
    const c = encoded[i + 2] === "=" ? 0 : ALPHABET.indexOf(encoded[i + 2] ?? "");
    const d = encoded[i + 3] === "=" ? 0 : ALPHABET.indexOf(encoded[i + 3] ?? "");
    const block = (a << 18) | (b << 12) | (c << 6) | d;
    if (offset < bytes.length) bytes[offset++] = (block >> 16) & 255;
    if (offset < bytes.length) bytes[offset++] = (block >> 8) & 255;
    if (offset < bytes.length) bytes[offset++] = block & 255;
  }
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-")
    throw new Error("O conteúdo gerado não é um PDF. Tente novamente.");
  return bytes;
}
export async function writeAndRegisterPdf(
  bytes: Uint8Array,
  operations: { write: (bytes: Uint8Array) => Promise<void>; verify: () => void; register: () => Promise<void>; discard: () => void },
): Promise<void> {
  try {
    await operations.write(bytes);
    operations.verify();
    await operations.register();
  } catch (error) {
    try { operations.discard(); } catch { /* Preserve the original failure. */ }
    throw error;
  }
}
