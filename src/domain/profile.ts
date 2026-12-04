import { z } from "zod";
export const profileSchema = z.object({
  version: z.literal(1),
  largeText: z.boolean().default(false),
  highContrast: z.boolean().default(false),
});
export type Profile = z.infer<typeof profileSchema>;
export const emptyProfile = (): Profile => profileSchema.parse({ version: 1 });
export const PROFILE_KEY = "rotapa.guide-profile.v1";
