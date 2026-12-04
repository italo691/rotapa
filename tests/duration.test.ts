import test from "node:test";
import assert from "node:assert/strict";
import { durationLabel, parseDuration } from "../src/domain/duration";
test("duração legível mantém minutos e rejeita valores inválidos no cadastro",()=>{
 for(const [text,minutes] of [["2h",120],["2h 30min",150],["90",90],["45min",45],["24h",1440]] as const) assert.equal(parseDuration(text),minutes);
 for(const text of ["2h 60min","0","25h","2.5h","-30","abc"]) assert.throws(()=>parseDuration(text));
 for(const minutes of [1,45,60,150,1440]) assert.equal(parseDuration(durationLabel(minutes)),minutes);
});
