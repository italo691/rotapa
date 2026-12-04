import type { Database, Trail } from "./models";
import { trails } from "../mocks/tourism.mock";
export function catalogOf(db: Database): Trail[] {
  return db.catalog ?? trails;
}
export function referencePrice(trail: Trail): string {
  if (trail.priceOnRequest) return "";
  return (
    (trail.suggestedMode === "group"
      ? (trail.suggestedGroupCents ?? 0)
      : trail.pricePerPersonCents) / 100
  )
    .toFixed(2)
    .replace(".", ",");
}
