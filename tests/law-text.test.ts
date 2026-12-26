import { expect, it } from "vitest";
import { AUTHORITIES } from "@/corpus/authorities";
import { lawText } from "@/lib/law-text";

it("shows readers no reviewer notes, and says when a source still needs a lawyer", () => {
  for (const a of AUTHORITIES)
    for (const lang of ["bn", "en"] as const) {
      const t = lawText(a, lang);
      expect(`${t.passage} ${t.section}`, a.id).not.toMatch(/VERIFY|OUT_OF_SCOPE/);
      expect(t.passage.length, a.id).toBeGreaterThan(60);
      expect(t.meaning?.length, a.id).toBeGreaterThan(20);
      expect(t.title, a.id).not.toMatch(/DCOG|ডিসিওজি/);
      if (a.verifyRequired) expect(t.needsCheck, a.id).toBe(true);
      if (a.textKind === "verbatim") expect(t.passage, a.id).toBe(lang === "bn" && a.passageBn ? a.passageBn : a.passage);
    }
});
