import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DIR = path.resolve(__dirname, "..", "..", "supabase", "migrations");
const file = readdirSync(DIR).find((name) => name.endsWith("_gen_telemetry.sql")) ?? "";
const sql = file ? readFileSync(path.join(DIR, file), "utf8") : "";

describe("the generator telemetry migration", () => {
  it("sorts after every earlier migration, so it applies last", () => {
    const all = readdirSync(DIR).sort();
    expect(all[all.length - 1]).toBe(file);
  });

  it("creates the four tables the router writes", () => {
    for (const table of ["gen_runs", "gen_calls", "gate_runs", "provider_state"])
      expect(sql, table).toMatch(new RegExp("create table public\\." + table + " \\("));
  });

  it("locks every new table to service_role, like the init migration", () => {
    for (const table of ["gen_runs", "gen_calls", "gate_runs", "provider_state"])
      expect(sql, table).toContain("alter table public." + table);
    expect(sql).toMatch(/revoke all on public\.gen_runs/);
    expect(sql).not.toMatch(/create policy/i);
  });

  it("drops only gate_runs, the one table it replaces", () => {
    const drops = [...sql.matchAll(/drop table[^;]*;/gi)].map((m) => m[0]);
    expect(drops).toEqual(["drop table if exists public.gate_runs;"]);
  });

  it("names the error classes the router uses", () => {
    for (const cls of ["RATE_MINUTE", "RATE_DAY", "OUTAGE", "AUTH", "TRUNCATED", "BAD_OUTPUT"])
      expect(sql).toContain(cls);
  });
});
