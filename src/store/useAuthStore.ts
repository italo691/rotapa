import { create } from "zustand";
import { localAuth } from "@/services/auth";
import { errorMessage, useAppStore } from "./useAppStore";
interface AuthState {
  ready: boolean;
  hasAccount: boolean;
  signedIn: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  register: (
    name: string,
    identifier: string,
    password: string,
  ) => Promise<string>;
  signIn: (identifier: string, password: string) => Promise<void>;
  resetPassword: (
    identifier: string,
    code: string,
    password: string,
  ) => Promise<string>;
  signOut: () => void;
}
let initializing: Promise<void> | null = null;
export const useAuthStore = create<AuthState>((set) => ({
  ready: false,
  hasAccount: false,
  signedIn: false,
  error: null,
  initialize: () => {
    if (initializing) return initializing;
    initializing = (async () => {
      try {
        const account = await localAuth.read();
        set({ ready: true, hasAccount: account !== null, error: null });
      } catch (error) {
        set({ ready: false, error: errorMessage(error) });
      } finally {
        initializing = null;
      }
    })();
    return initializing;
  },
  register: async (name, identifier, password) => {
    const result = await localAuth.register(name, identifier, password);
    set({ hasAccount: true });
    return result.recoveryCode;
  },
  signIn: async (identifier, password) => {
    const account = await localAuth.signIn(identifier, password);
    if (!useAppStore.getState().ready)
      await useAppStore.getState().initialize();
    const app = useAppStore.getState();
    if (!app.ready)
      throw new Error(
        app.bootError ?? "Não foi possível abrir os dados locais.",
      );
    if (app.data.guide.name === "Guia de demonstração") {
      await app.saveGuide({ ...app.data.guide, name: account.name });
    }
    set({ signedIn: true });
  },
  resetPassword: async (identifier, code, password) => {
    const result = await localAuth.resetPassword(identifier, code, password);
    set({ signedIn: false, hasAccount: true });
    return result.recoveryCode;
  },
  signOut: () => set({ signedIn: false }),
}));
