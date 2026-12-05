import { describe, expect, it } from "vitest";
import { gateSignature } from "./pipeline";

describe("gateSignature", () => {
  it("hashes the sorted check ids, so the report's gate order does not matter", () => {
    const first = gateSignature([
      { gate: "differential", ok: true, message: "fine" },
      { gate: "contract", ok: false, message: "bad" },
    ]);
    const second = gateSignature([
      { gate: "contract", ok: true, message: "different message, same ids" },
      { gate: "differential", ok: false, message: "" },
    ]);
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{16}$/);
  });

  it("changes when the check set changes, and is empty-stable", () => {
    const pair = gateSignature([
      { gate: "contract", ok: true, message: "" },
      { gate: "differential", ok: true, message: "" },
    ]);
    const single = gateSignature([{ gate: "contract", ok: true, message: "" }]);
    expect(pair).not.toBe(single);
    expect(gateSignature([])).toMatch(/^[0-9a-f]{16}$/);
  });
});
