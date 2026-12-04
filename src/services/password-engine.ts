import { create } from "zustand";
import { Platform } from "react-native";
import { deriveWebPassword } from "@/domain/password-engine";
import type { PasswordDeriver } from "@/domain/auth";
let nativeDeriver: PasswordDeriver | null = null;
interface EngineState {
  ready: boolean;
  error: string | null;
  generation: number;
  retry: () => void;
}
export const usePasswordEngine = create<EngineState>((set) => ({
  ready:
    Platform.OS === "web" && typeof globalThis.crypto?.subtle !== "undefined",
  error:
    Platform.OS === "web" && typeof globalThis.crypto?.subtle === "undefined"
      ? "Abra por HTTPS ou no aplicativo para proteger a senha."
      : null,
  generation: 0,
  retry: () =>
    set((state) => ({
      generation: state.generation + 1,
      ready:
        Platform.OS === "web" &&
        typeof globalThis.crypto?.subtle !== "undefined",
      error:
        Platform.OS === "web" &&
        typeof globalThis.crypto?.subtle === "undefined"
          ? "Abra por HTTPS ou no aplicativo para proteger a senha."
          : null,
    })),
}));
export function registerPasswordEngine(derive: PasswordDeriver): void {
  nativeDeriver = derive;
  usePasswordEngine.setState({ ready: true, error: null });
}
export function unregisterPasswordEngine(message: string | null): void {
  nativeDeriver = null;
  usePasswordEngine.setState({ ready: false, error: message });
}
export async function derivePassword(
  password: string,
  salt: string,
): Promise<string> {
  if (Platform.OS === "web") return deriveWebPassword(password, salt);
  if (!nativeDeriver)
    throw new Error(
      "A proteção local ainda não está pronta. Aguarde ou toque em Reiniciar proteção.",
    );
  return nativeDeriver(password, salt);
}
