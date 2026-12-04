import { derivePassword } from "./password-engine";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { createLocalAuth, type AuthStorage } from "@/domain/auth";
const storage: AuthStorage = {
  getItem: async (key) => {
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined")
        throw new Error("Armazenamento do navegador indisponível.");
      return localStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key, value) => {
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined")
        throw new Error("Armazenamento do navegador indisponível.");
      localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
};
export const localAuth = createLocalAuth(
  storage,
  (bytes) =>
    Array.from(Crypto.getRandomBytes(bytes), (value) =>
      value.toString(16).padStart(2, "0"),
    ).join(""),
  derivePassword,
);
