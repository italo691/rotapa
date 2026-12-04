import { createTextCommit } from "./text-commit";
export function createPhoneCommit(initial: string, timeoutMs = 1500) {
  return createTextCommit(initial, {
    timeout: "O teclado ainda não confirmou o telefone. Toque no telefone, confira o número e depois toque no ponto de encontro antes de salvar novamente.",
    failed: "Não foi possível confirmar o telefone.",
    closed: "A edição do telefone foi encerrada.",
  }, timeoutMs);
}
