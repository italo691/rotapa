import { repository } from "@/data/local";
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  emptyProfile,
  PROFILE_KEY,
  profileSchema,
  type Profile,
} from "@/domain/profile";
interface ProfileState {
  data: Profile;
  ready: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  save: (profile: Profile) => Promise<void>;
}
let initializing: Promise<void> | null = null;
let queue: Promise<void> = Promise.resolve();
export const useProfileStore = create<ProfileState>((set, get) => ({
  data: emptyProfile(),
  ready: false,
  error: null,
  initialize: () => {
    if (get().ready) return Promise.resolve();
    if (initializing) return initializing;
    initializing = (async () => {
      try {
        const db = await repository.read();
        const raw = db.preferences
          ? null
          : await AsyncStorage.getItem(PROFILE_KEY);
        const parsed: unknown =
          db.preferences ?? (raw ? JSON.parse(raw) : emptyProfile());
        set({ data: profileSchema.parse(parsed), ready: true, error: null });
      } catch {
        set({
          error:
            "Não foi possível abrir as preferências. Seus dados foram preservados. Tente novamente.",
          ready: false,
        });
      } finally {
        initializing = null;
      }
    })();
    return initializing;
  },
  save: (profile) => {
    const valid = profileSchema.parse(profile);
    const task = queue.then(async () => {
      if (!get().ready)
        throw new Error("Abra as preferências antes de salvar.");
      await repository.update((db) => {
        db.preferences = valid;
      });
      set({ data: valid, error: null });
    });
    queue = task.catch(() => undefined);
    return task;
  },
}));
