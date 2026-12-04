import { test } from "node:test";
import assert from "node:assert/strict";
import { trailSchema, databaseSchema, emptyDatabase } from "../src/domain/models";
import { trails } from "../src/mocks/tourism.mock";
test("fichas antigas permanecem válidas e novas informações sobrevivem ao backup", () => {
  const old = trails[0]!;
  assert.equal(trailSchema.parse(old).meetingPoint, undefined);
  const updated = trailSchema.parse({...old, meetingPoint:"Praça central", recommendations:"Levar água", preparation:"Chapéu", includedItems:["Guia"]});
  const restored = databaseSchema.parse(JSON.parse(JSON.stringify({...emptyDatabase(), catalog:[updated]})));
  assert.deepEqual(restored.catalog?.[0], updated);
  assert.equal(trailSchema.safeParse({...old, meetingPoint:"x".repeat(301)}).success,false);
});
