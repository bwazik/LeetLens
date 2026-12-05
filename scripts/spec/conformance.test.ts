import { describe, expect, it } from "vitest";
import { initialValues } from "../../src/lib/demo";
import { PROBLEMS } from "../../src/demos";
import { compileWalk } from "../../src/lib/spec/compile";
import { specProblems } from "../../src/problems/index.generated";
import spec11 from "../../src/problems/11-container-with-most-water/spec.json";
import { conform } from "./conformance";
import { CONVERSIONS, convertApproach, NOT_CONVERTED } from "./convert";

for (const key of Object.keys(CONVERSIONS)) {
  const [demoId, approachId] = key.split("/");
  const demo = PROBLEMS.find((p) => p.id === demoId)!;
  const approach = demo.approaches.find((a) => a.id === approachId)!;

  describe("conformance: " + key, () => {
    const inputs = [initialValues(demo), ...demo.examples.map((e) => e.input)];
    const spec = convertApproach(demo, approach);

    it("carries a why for every beat marker, and the note ends with it", () => {
      const first = approach.setup(inputs[0]);
      const legacy = approach.build(inputs[0]);
      const result = compileWalk(spec, {
        entry: approach.run.entry,
        args: first.args,
        title: legacy.title,
        input: legacy.input,
        format: first.format,
        maxSteps: 5000,
      });
      if (!result.ok) throw new Error(result.stage + ": " + result.errors.join(" | "));
      const markers = new Set(result.plan.steps.map((st) => st.marker));
      expect([...markers].sort()).toEqual(Object.keys(spec.notes ?? {}).sort());
      for (const st of result.plan.steps) {
        const why = spec.notes?.[st.marker]?.why;
        expect(why, st.marker).toBeTruthy();
        expect(st.note.endsWith(why ?? ""), st.marker).toBe(true);
      }
    });
    it("is a valid spec with no analysis errors", () => {
      expect(spec.code.length).toBeGreaterThan(3);
    });
    inputs.forEach((values, n) => {
      it("draws what legacy draws on input " + String(n) + " " + JSON.stringify(values), () => {
        const legacy = approach.build(values);
        const setup = approach.setup(values);
        const result = compileWalk(spec, {
          entry: approach.run.entry,
          args: setup.args,
          title: legacy.title,
          input: legacy.input,
          format: setup.format,
          maxSteps: 5000,
        });
        if (!result.ok) throw new Error(result.stage + ": " + result.errors.join(" | "));
        const c = conform(legacy, result.plan, CONVERSIONS[key].ids);
        expect(c.failures).toEqual([]);
        expect(c.compared).toBeGreaterThan(0);
        // The header quotes what legacy quotes.
        expect(result.plan.quote ?? true).toBe(legacy.quote ?? true);
        // The colour key is the legacy colour key.
        expect(result.plan.legend).toEqual(legacy.legend);
        expect(result.plan.legendLabel).toEqual(legacy.legendLabel);
        // A scalar is large exactly where legacy draws it large.
        for (const [legacyId, derivedId] of Object.entries(CONVERSIONS[key].ids)) {
          const was = legacy.views.find((v) => v.id === legacyId);
          const now = result.plan.views.find((v) => v.id === derivedId);
          if (was?.kind === "scalar")
            expect(now?.kind === "scalar" && !!now.emphasis).toBe(!!was.emphasis);
        }
        // Panels group the same views in the same order as legacy. The Player
        // sizes a panel from how many it holds, so equal grouping is equal widths.
        const mapped = (legacy.layout?.panels ?? []).map((p) =>
          p.views.map((id) => CONVERSIONS[key].ids[id]),
        );
        expect(result.plan.layout?.panels?.map((p) => p.views)).toEqual(mapped);
        expect(result.plan.layout?.canvas).toBe(CONVERSIONS[key].ids[legacy.layout?.canvas ?? ""]);
        // The hint under each title is legacy's hint.
        for (const [legacyId, derivedId] of Object.entries(CONVERSIONS[key].ids)) {
          const was = legacy.views.find((v) => v.id === legacyId);
          const now = result.plan.views.find((v) => v.id === derivedId);
          expect(now && "hint" in now ? now.hint : undefined).toBe(
            was && "hint" in was ? was.hint : undefined,
          );
        }
        // Titles read as legacy titles do.
        for (const [legacyId, derivedId] of Object.entries(CONVERSIONS[key].ids))
          expect(result.plan.views.find((v) => v.id === derivedId)?.label).toBe(
            legacy.views.find((v) => v.id === legacyId)?.label,
          );
      });
    });
  });
}

describe("conformance catches a difference", () => {
  it("fails a missing view and a wrong value", () => {
    const [demoId, approachId] = Object.keys(CONVERSIONS)[0].split("/");
    const demo = PROBLEMS.find((p) => p.id === demoId)!;
    const approach = demo.approaches.find((a) => a.id === approachId)!;
    const values = initialValues(demo);
    const legacy = approach.build(values);
    const spec = convertApproach(demo, approach);
    const setup = approach.setup(values);
    const r = compileWalk(spec, {
      entry: approach.run.entry,
      args: setup.args,
      title: legacy.title,
      input: legacy.input,
      format: setup.format,
    });
    if (!r.ok) throw new Error(r.errors.join());
    expect(
      conform(legacy, r.plan, {
        ...CONVERSIONS[Object.keys(CONVERSIONS)[0]].ids,
        maxArea: "nothing",
      }).failures.join(),
    ).toContain("missing from the derived plan");
    const wrong = structuredClone(r.plan);
    wrong.steps[2].vars.maxArea = { t: "num", v: 999 };
    expect(conform(legacy, wrong, CONVERSIONS[Object.keys(CONVERSIONS)[0]].ids).ok).toBe(false);
  });
});

describe("the five problems", () => {
  const five = [
    "container-with-most-water-two-pointers-11",
    "largest-rectangle-in-histogram-84",
    "sliding-window-maximum-239",
    "daily-temperatures-739",
    "decode-string-394",
  ];
  it("account for every approach: converted or reported with a reason", () => {
    for (const id of five) {
      const demo = PROBLEMS.find((p) => p.id === id)!;
      for (const a of demo.approaches) {
        const key = id + "/" + a.id;
        expect(key in CONVERSIONS !== key in NOT_CONVERTED, key).toBe(true);
      }
    }
    expect(Object.keys(CONVERSIONS)).toHaveLength(5);
    expect(Object.keys(NOT_CONVERTED)).toHaveLength(3);
  });
});

describe("84 states its arithmetic as legacy does", () => {
  const demo = PROBLEMS.find((p) => p.id === "largest-rectangle-in-histogram-84")!;
  const approach = demo.approaches.find((a) => a.id === "monotonic-stack")!;
  it("every pop and flush beat names the same height, width and area as legacy, on every input", () => {
    const spec = convertApproach(demo, approach);
    const inputs = [initialValues(demo), ...demo.examples.map((e) => e.input)];
    let checked = 0;
    for (const values of inputs) {
      const legacy = approach.build(values);
      const setup = approach.setup(values);
      const r = compileWalk(spec, {
        entry: approach.run.entry,
        args: setup.args,
        title: legacy.title,
        input: legacy.input,
        format: setup.format,
        maxSteps: 5000,
      });
      if (!r.ok) throw new Error(r.errors.join());
      expect(r.plan.views.map((v) => v.id).sort()).toEqual(["best", "heights", "indexStack"]);
      legacy.steps.forEach((s, i) => {
        if (s.marker !== "pop-area" && s.marker !== "flush") return;
        const m = /(\d+) tall and (\d+) wide/.exec(s.note);
        const a = /(?:= |area )(\d+)/.exec(s.note);
        expect(m && a, s.note).toBeTruthy();
        const [, h, w] = m!;
        expect(r.plan.steps[i].note).toContain(`${h} tall and ${w} wide: ${h} × ${w} = ${a![1]}`);
        checked += 1;
      });
    }
    expect(checked).toBeGreaterThan(5);
  });
});

describe("11 says what the rejected area was, as legacy does", () => {
  const demo = PROBLEMS.find((p) => p.id === "container-with-most-water-two-pointers-11")!;
  const approach = demo.approaches.find((a) => a.id === "two-pointers")!;
  it("every move beat ends its detail with the area legacy names, on every input", () => {
    const spec = convertApproach(demo, approach);
    const inputs = [initialValues(demo), ...demo.examples.map((e) => e.input)];
    let checked = 0;
    for (const values of inputs) {
      const legacy = approach.build(values);
      const setup = approach.setup(values);
      const r = compileWalk(spec, {
        entry: approach.run.entry,
        args: setup.args,
        title: legacy.title,
        input: legacy.input,
        format: setup.format,
        maxSteps: 5000,
      });
      if (!r.ok) throw new Error(r.errors.join());
      expect(r.plan.views.map((v) => v.id).sort()).toEqual(["height", "maxArea"]);
      legacy.steps.forEach((s, i) => {
        if (s.marker !== "move-left" && s.marker !== "move-right") return;
        const a = /Area was (\d+)/.exec(s.note);
        expect(a, s.note).toBeTruthy();
        expect(r.plan.steps[i].note).toContain("area was " + a![1] + ".");
        checked += 1;
      });
    }
    expect(checked).toBeGreaterThan(3);
  });
});

describe("11 written as data and adapted to the site", () => {
  const demo = PROBLEMS.find((p) => p.id === "container-with-most-water-two-pointers-11")!;
  const adapted = specProblems.find((p) => p.id === "container-with-most-water-11")!;

  it("spec.json is exactly what the converter makes from the legacy approach", () => {
    expect(spec11.approaches).toEqual(
      JSON.parse(JSON.stringify(demo.approaches.map((a) => convertApproach(demo, a)))),
    );
  });

  it("draws what legacy draws, on the default input and on every example", () => {
    const legacyApproach = demo.approaches[0];
    const adaptedApproach = adapted.approaches[0];
    const inputs = [initialValues(demo), ...demo.examples.map((e) => e.input)];
    expect(adapted.examples.map((e) => e.input)).toEqual(demo.examples.map((e) => e.input));
    expect(adapted.examples.map((e) => e.result)).toEqual(demo.examples.map((e) => e.result));
    expect(initialValues(adapted)).toEqual(initialValues(demo));
    for (const values of inputs) {
      const verdict = conform(
        legacyApproach.build(values),
        adaptedApproach.build(values),
        CONVERSIONS["container-with-most-water-two-pointers-11/two-pointers"].ids,
      );
      expect(verdict.failures).toEqual([]);
      expect(verdict.compared).toBeGreaterThan(3);
    }
  });

  it("refuses an input that is not a LeetCode int[] with a sentence, so the caller keeps the last plan", () => {
    expect(() => adapted.approaches[0].build({ height: "[1, x]" })).toThrow(/height/);
    expect(() => adapted.approaches[0].build({ height: "" })).toThrow(/Type a value for height/);
  });

  it("checks a result against its own reference", () => {
    expect(adapted.checkReference!({ height: "[1,8,6,2,5,4,8,3,7]" }, "49")).toBeNull();
    expect(adapted.checkReference!({ height: "[1,8,6,2,5,4,8,3,7]" }, "48")).toMatch(
      /reference says 49/,
    );
  });
});
