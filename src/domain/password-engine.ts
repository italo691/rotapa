export const PASSWORD_ITERATIONS = 600_000;
export async function deriveWebPassword(
  password: string,
  saltHex: string,
): Promise<string> {
  if (!globalThis.crypto?.subtle)
    throw new Error(
      "Proteção de senha indisponível. Abra por HTTPS ou no aplicativo.",
    );
  const salt = Uint8Array.from(saltHex.match(/.{2}/g) ?? [], (value) =>
    Number.parseInt(value, 16),
  );
  if (!/^[0-9a-f]{32}$/.test(saltHex))
    throw new Error("Salt da conta inválido.");
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const output = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PASSWORD_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return Array.from(new Uint8Array(output), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
}
// HTML estático, sem recursos externos. A origem HTTPS é apenas uma base
// para o contexto seguro do WebView; o documento é fornecido em memória.
export const PASSWORD_ENGINE_SCRIPT = `
(function () {
  function send(value) { window.ReactNativeWebView.postMessage(JSON.stringify(value)); }
  window.__rotapaDerive = async function (input) {
    try {
      if (!input || typeof input.id !== 'string' || typeof input.password !== 'string' || input.password.length > 128 || typeof input.salt !== 'string' || !/^[0-9a-f]{32}$/.test(input.salt)) throw new Error('Pedido inválido.');
      if (!window.crypto || !window.crypto.subtle) throw new Error('WebCrypto indisponível. Atualize o Android System WebView.');
      var salt = new Uint8Array(input.salt.match(/.{2}/g).map(function (value) { return parseInt(value, 16); }));
      var key = await window.crypto.subtle.importKey('raw', new TextEncoder().encode(input.password), 'PBKDF2', false, ['deriveBits']);
      var output = await window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: ${PASSWORD_ITERATIONS}, hash: 'SHA-256' }, key, 256);
      var hash = Array.from(new Uint8Array(output), function (value) { return value.toString(16).padStart(2, '0'); }).join('');
      send({ type: 'result', id: input.id, hash: hash });
    } catch (error) { send({ type: 'failure', id: input && input.id, message: error instanceof Error ? error.message : 'Falha ao proteger a senha.' }); }
  };
  if (window.crypto && window.crypto.subtle) send({ type: 'ready' });
  else send({ type: 'unavailable', message: 'WebCrypto indisponível. Atualize o Android System WebView e tente novamente.' });
})();`;
export const PASSWORD_ENGINE_HTML = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'"></head><body><script>${PASSWORD_ENGINE_SCRIPT}</script></body></html>`;
