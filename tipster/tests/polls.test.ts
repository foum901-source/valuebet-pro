import { describe, it, expect } from "vitest";
import { validatePoll, tallyPoll } from "../lib/polls";
describe("Host-Fragen", () => {
  it("gueltige Frage wird bereinigt", () => {
    const r = validatePoll("  Wer wird\nMeister? ", ["Bayern", " Leverkusen ", "", "  "]);
    expect(r).toEqual({ ok: true, value: { question: "Wer wird Meister?", options: ["Bayern", "Leverkusen"] } });
  });
  it("lehnt zu kurz, zu wenig/viel, doppelt ab", () => {
    for (const [q, o] of [["ab", ["a", "b"]], ["Frage?", ["nur eine"]], ["Frage?", ["1", "2", "3", "4", "5"]], ["Frage?", ["Ja", "ja"]], [null, ["a", "b"]], ["Frage?", "x"]] as const) expect(validatePoll(q, o).ok).toBe(false);
  });
  it("kuerzt zu lange Texte", () => { const r = validatePoll("x".repeat(500), ["a".repeat(99), "b"]); expect(r.ok && r.value.question.length).toBe(140); expect(r.ok && r.value.options[0].length).toBe(40); });
  it("zaehlt und ignoriert ungueltige Indizes", () => {
    expect(tallyPoll(3, [{ option_idx: 0, mine: false }, { option_idx: 2, mine: true }, { option_idx: 7, mine: false }, { option_idx: -1, mine: false }, { option_idx: 0.5, mine: false }])).toEqual({ counts: [1, 0, 1], n: 2, mine: 2 });
  });
});
