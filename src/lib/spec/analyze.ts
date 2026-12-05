/**
 * analyze.ts - what can be known about a WalkSpec before anything runs.
 *
 * Authoring time only: milliseconds, no model code executed. It reads `code`
 * with the TypeScript parser and ESLint's `no-undef`, and reuses the marker
 * scanner `run.ts` runs on plus the parser cross-check the gates use, so a beat
 * lands on the same line here as it does at run time. These are checks A2 to A4
 * of the plan (the resolve check that needs recordings lives in kinds.ts).
 *
 * Node only: it imports the gates' parser helper.
 */
import { Linter } from "eslint";
import ts from "typescript";
import { expectedMarkerLine, keptStructures } from "../../../scripts/gates-core";
import { scanStatements, statementBefore } from "../trace/markers";
import type { Watch, WalkSpec } from "./schema";

/** The beat line, as run.ts reads it: `// @step key`, optionally `if <expr>`. */
const STEP_MARKER = /^\s*\/\/\s*@step\s+([A-Za-z0-9_-]+)(?:\s+if\s+(.+?))?\s*$/;

export interface Marker {
  key: string;
  /** 1-based line of the marker comment in `code`. */
  line: number;
  /** 1-based line of the statement it follows, in `code`. */
  after: number;
  guard?: string;
}

/** One failed rule: the check it belongs to and a stable rule id, so a repair loop can tell failures apart without reading text. */
export interface Issue {
  check: "A2" | "A3" | "A4";
  rule: string;
  message: string;
  /** Where in the draft the failure sits, as a path the model can find: "watch[0]", "notes.init". */
  path?: string;
  /** The name the failure is about, when there is one: the watched variable, the marker key. */
  subject?: string;
  /** The value found at that path, when it is one value worth naming. */
  found?: string;
  /** What the rule allows instead, as a clause: "on an array: pointer, range, visited". */
  allowed?: string;
  /** One sentence that says the fix, in the draft's own names. */
  fix?: string;
}

export interface Analysis {
  markers: Marker[];
  /** Marker keys, once each, in order of first appearance. */
  keys: string[];
  /** Every name declared in the function (parameters and locals, function-wide). */
  declared: string[];
  /** Collections the code keeps that no watch entry draws. A warning, not a failure. */
  unwatched: string[];
  errors: string[];
  /** The same problems as `errors`, in the same order, each with its check and rule id. */
  issues: Issue[];
}

/** Names an expression may read without declaring them. */
export const GLOBALS = [
  "Math",
  "Number",
  "String",
  "Boolean",
  "Array",
  "Object",
  "Map",
  "Set",
  "JSON",
  "Infinity",
  "NaN",
  "undefined",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
];

/** Escape hatches a drawn walk never needs. */
const BANNED = [
  "eval",
  "Function",
  "require",
  "process",
  "globalThis",
  "window",
  "document",
  "fetch",
  "XMLHttpRequest",
  "setTimeout",
  "setInterval",
  "Reflect",
  "Proxy",
  "__hit",
  "__ctx",
];
/** Banned even when the walk declares a variable of that name. */
const ALWAYS_BANNED = ["eval", "Function", "__hit", "__ctx"];
const BANNED_PROPS = ["constructor", "__proto__", "prototype"];
const MUTATORS = [
  "push",
  "pop",
  "shift",
  "unshift",
  "splice",
  "sort",
  "reverse",
  "fill",
  "set",
  "add",
  "delete",
  "clear",
];

const MAX_LINE = 200;

function bindingNames(name: ts.BindingName, into: Set<string>): void {
  if (ts.isIdentifier(name)) into.add(name.text);
  else for (const el of name.elements) if (ts.isBindingElement(el)) bindingNames(el.name, into);
}

/** Names declared anywhere under `root`: parameters, let/const/var, functions, catch variables. */
function declaredIn(root: ts.Node): Set<string> {
  const names = new Set<string>();
  const walk = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) || ts.isParameter(node)) bindingNames(node.name, names);
    else if (ts.isFunctionDeclaration(node) && node.name) names.add(node.name.text);
    ts.forEachChild(node, walk);
  };
  walk(root);
  return names;
}

/** Names declared inside the function called `entry` in `source` (parameters and locals, function-wide). */
export function declaredNames(source: string, entry: string): string[] {
  const file = ts.createSourceFile("walk.ts", source, ts.ScriptTarget.Latest, true);
  const fn = file.statements.find(
    (st): st is ts.FunctionDeclaration => ts.isFunctionDeclaration(st) && st.name?.text === entry,
  );
  return fn ? [...declaredIn(fn), entry] : [];
}

/** Identifier reads in an expression: not property names, not keys, not names the expression declares itself. */
export function identifiersOf(expression: string): { names: string[]; problem?: string } {
  const file = ts.createSourceFile(
    "expr.ts",
    "(" + expression + ");",
    ts.ScriptTarget.Latest,
    true,
  );
  const diagnostics =
    ts.transpileModule("(" + expression + ");", { reportDiagnostics: true }).diagnostics ?? [];
  if (diagnostics.length > 0) return { names: [], problem: "does not parse as an expression" };
  const local = declaredIn(file);
  const names = new Set<string>();
  const walk = (node: ts.Node): void => {
    if (ts.isIdentifier(node)) {
      const parent = node.parent;
      const isProp = ts.isPropertyAccessExpression(parent) && parent.name === node;
      const isKey = ts.isPropertyAssignment(parent) && parent.name === node;
      if (!isProp && !isKey && !local.has(node.text)) names.add(node.text);
    }
    ts.forEachChild(node, walk);
  };
  walk(file);
  return { names: [...names] };
}

function watchNames(watch: Watch[]): { name: string; expr?: string; overlayVars: string[] }[] {
  return watch.map((w) => {
    if (typeof w === "string") return { name: w, overlayVars: [] };
    const overlayVars = (w.overlays ?? []).flatMap((o) =>
      o.role === "range" ? o.var.split(",").map((v) => v.trim()) : [o.var],
    );
    return { name: w.name, expr: w.expr, overlayVars };
  });
}

function bannedProblems(file: ts.SourceFile, declared: Set<string>): string[] {
  const problems: string[] = [];
  const walk = (node: ts.Node): void => {
    const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
    if (
      ts.isIdentifier(node) &&
      BANNED.includes(node.text) &&
      !(declared.has(node.text) && !ALWAYS_BANNED.includes(node.text)) &&
      !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node)
    )
      problems.push("line " + String(line) + ": " + node.text + " is not allowed in a walk");
    if (ts.isPropertyAccessExpression(node) && BANNED_PROPS.includes(node.name.text))
      problems.push("line " + String(line) + ": ." + node.name.text + " is not allowed in a walk");
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
      problems.push("line " + String(line) + ": import() is not allowed in a walk");
    ts.forEachChild(node, walk);
  };
  walk(file);
  return problems;
}

/** Names a statement tree assigns or mutates: x = , x += , x++, x[i] = , x.push(). */
function mutatedNames(root: ts.Node): Set<string> {
  const names = new Set<string>();
  const baseOf = (e: ts.Expression): string | null => {
    let cur: ts.Expression = e;
    while (
      ts.isElementAccessExpression(cur) ||
      ts.isPropertyAccessExpression(cur) ||
      ts.isParenthesizedExpression(cur)
    )
      cur = cur.expression;
    return ts.isIdentifier(cur) ? cur.text : null;
  };
  const walk = (node: ts.Node): void => {
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      node.operatorToken.kind <= ts.SyntaxKind.LastAssignment
    ) {
      const n = baseOf(node.left);
      if (n) names.add(n);
    }
    if (
      (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) &&
      (node.operator === ts.SyntaxKind.PlusPlusToken ||
        node.operator === ts.SyntaxKind.MinusMinusToken)
    ) {
      const n = baseOf(node.operand);
      if (n) names.add(n);
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      MUTATORS.includes(node.expression.name.text)
    ) {
      const n = baseOf(node.expression.expression);
      if (n) names.add(n);
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
      names.add(node.name.text);
    ts.forEachChild(node, walk);
  };
  walk(root);
  return names;
}

function lintUndefined(source: string): string[] {
  const linter = new Linter({ configType: "flat" });
  const globals: Record<string, "readonly"> = {};
  for (const g of GLOBALS) globals[g] = "readonly";
  const messages = linter.verify(
    source,
    [
      {
        files: ["**/*.js"],
        languageOptions: { ecmaVersion: "latest", sourceType: "script", globals },
        rules: { "no-undef": "error" },
      },
    ],
    "walk.js",
  );
  return messages.map(
    (m) => (m.fatal ? "syntax error on line " : "line ") + String(m.line) + ": " + m.message,
  );
}

/** Checks A2 (names), A3 (scope) and A4 (markers). Collects every problem instead of stopping at the first. */
export function analyzeWalk(spec: WalkSpec, entry?: string): Analysis {
  const errors: string[] = [];
  const issues: Issue[] = [];
  const fail = (
    check: Issue["check"],
    rule: string,
    message: string,
    parts: Pick<Issue, "path" | "subject" | "found" | "allowed" | "fix"> = {},
  ): void => {
    errors.push(message);
    issues.push({ check, rule, message, ...parts });
  };
  const source = spec.code.join("\n");
  const lines = spec.code;

  // A3: size, parse, undefined names, banned names.
  lines.forEach((line, i) => {
    if (line.length > MAX_LINE)
      fail(
        "A3",
        "line-length",
        "line " + String(i + 1) + " is longer than " + String(MAX_LINE) + " characters",
        {
          path: "code line " + String(i + 1),
          found: String(line.length) + " characters",
          allowed: String(MAX_LINE) + " characters or fewer",
          fix: "Split the statement over two lines.",
        },
      );
  });
  const syntax = ts.transpileModule(source, { reportDiagnostics: true }).diagnostics ?? [];
  const file = ts.createSourceFile("walk.ts", source, ts.ScriptTarget.Latest, true);
  if (syntax.length > 0) {
    for (const d of syntax.slice(0, 3)) {
      const at = d.start === undefined ? 0 : file.getLineAndCharacterOfPosition(d.start).line + 1;
      fail(
        "A3",
        "parse",
        "code does not parse: line " +
          String(at) +
          ": " +
          ts.flattenDiagnosticMessageText(d.messageText, " "),
        {
          path: "code line " + String(at),
          fix:
            "Write the line as JavaScript: " + ts.flattenDiagnosticMessageText(d.messageText, " "),
        },
      );
    }
    return { markers: [], keys: [], declared: [], unwatched: [], errors, issues };
  }
  for (const m of lintUndefined(source)) {
    const name = /\b([A-Za-z_$][A-Za-z0-9_$]*)\b(?=[^A-Za-z0-9_$]*$)/.exec(m)?.[1];
    fail("A3", "undefined-name", "undefined name, " + m, {
      path: "code",
      ...(name ? { found: name } : {}),
      fix: "Declare it in the function before it is read.",
    });
  }

  const fn = file.statements.find(
    (s): s is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(s) && !!s.name && (entry === undefined || s.name.text === entry),
  );
  if (!fn) {
    fail(
      "A3",
      "no-function",
      entry ? "code has no function named " + entry : "code has no function declaration",
      {
        path: "code",
        ...(entry ? { found: "no function named " + entry } : {}),
        ...(entry ? { allowed: "one function named " + entry } : {}),
        fix: "Declare it exactly as the signature says.",
      },
    );
    return { markers: [], keys: [], declared: [], unwatched: [], errors, issues };
  }
  const declared = declaredIn(fn);
  declared.add(fn.name?.text ?? "");
  for (const m of bannedProblems(file, declared))
    fail("A3", "banned", m, {
      path: "code",
      fix: "Write the step out with plain JavaScript instead.",
    });

  // A4: markers.
  const scan = scanStatements(lines);
  const markers: Marker[] = [];
  lines.forEach((text, index) => {
    const m = text.match(STEP_MARKER);
    if (!m) {
      if (/@step\b/.test(text))
        fail(
          "A4",
          "marker-grammar",
          "line " +
            String(index + 1) +
            ": a marker is `// @step <key>` with an optional `if <expression>`",
          {
            path: "code line " + String(index + 1),
            found: text.trim(),
            allowed: "`// @step <key>` with an optional `if <expression>`",
            fix: "Write the key after @step, using letters, digits, - and _.",
          },
        );
      return;
    }
    const above = statementBefore(scan, index);
    const expected = expectedMarkerLine(source, index + 1);
    if (above < 0 || expected === null) {
      fail(
        "A4",
        "marker-no-statement",
        "marker " +
          m[1] +
          " on line " +
          String(index + 1) +
          " follows no statement; put it after the statement it describes",
        {
          path: "code line " + String(index + 1),
          subject: m[1],
          found: "a marker with no statement above it",
          fix: "Move it under the statement whose result it shows.",
        },
      );
      return;
    }
    if (above + 1 !== expected)
      fail(
        "A4",
        "marker-scanner-mismatch",
        "marker " +
          m[1] +
          " on line " +
          String(index + 1) +
          ": the scanner puts it after line " +
          String(above + 1) +
          " but the parser says line " +
          String(expected),
      );
    if (/^\s*(return|throw|break|continue)\b/.test(lines[expected - 1] ?? ""))
      fail(
        "A4",
        "marker-dead",
        "marker " +
          m[1] +
          " on line " +
          String(index + 1) +
          " sits after a " +
          (lines[expected - 1] ?? "").trim().split(/\W/)[0] +
          ", so it can never fire",
        {
          path: "code line " + String(index + 1),
          subject: m[1],
          found: "a marker after " + (lines[expected - 1] ?? "").trim(),
          fix: "Put the marker before the return, on the last statement the loop runs.",
        },
      );
    if (m[2]) {
      const ids = identifiersOf(m[2]);
      if (ids.problem)
        fail("A4", "guard-parse", "marker " + m[1] + " guard " + ids.problem, {
          path: "marker " + m[1],
          subject: m[1],
          found: m[2] ?? "",
          fix: "Write the guard as a JavaScript expression.",
        });
      for (const id of ids.names)
        if (!declared.has(id) && !GLOBALS.includes(id))
          fail(
            "A4",
            "guard-undeclared",
            "marker " + m[1] + " guard reads " + id + ", which the function does not declare",
            {
              path: "marker " + m[1],
              subject: m[1],
              found: id,
              allowed: "declared names: " + [...declared].filter(Boolean).join(", "),
              fix: "Guard on a name the function declares.",
            },
          );
    }
    markers.push({ key: m[1] ?? "", line: index + 1, after: expected, guard: m[2] });
  });
  const keys = [...new Set(markers.map((m) => m.key))];
  if (markers.length === 0)
    fail("A4", "no-markers", "code has no `// @step <key>` marker, so there are no beats", {
      path: "code",
      found: "no markers",
      fix: "Add a `// @step <key>` line after each statement that changes what the viewer sees.",
    });
  for (const key of Object.keys(spec.notes ?? {}))
    if (!keys.includes(key))
      fail(
        "A4",
        "note-key",
        "notes." +
          key +
          " is not a marker key in code; the keys are " +
          (keys.join(", ") || "(none)"),
        {
          path: "notes." + key,
          subject: key,
          found: key,
          allowed: "the marker keys: " + (keys.join(", ") || "(none)"),
          fix: "Key the note by a marker that is in the code.",
        },
      );

  // Where a watch entry sits, so a failure names a path the model can find in its own draft.
  const atWatch = (name: string): string => {
    const at = spec.watch.findIndex((w) => (typeof w === "string" ? w : w.name) === name);
    return at >= 0 ? "watch[" + String(at) + "]" : "watch";
  };

  // A2: watched names exist.
  const watched = watchNames(spec.watch);
  for (const w of watched) {
    if (w.expr) {
      const ids = identifiersOf(w.expr);
      if (ids.problem)
        fail("A2", "expr-parse", w.name + ": expr " + ids.problem, {
          path: atWatch(w.name) + ".expr",
          subject: w.name,
          found: w.expr,
          fix: "Write the expression as JavaScript over the names the function declares.",
        });
      for (const id of ids.names)
        if (!declared.has(id) && !GLOBALS.includes(id))
          fail(
            "A2",
            "expr-undeclared",
            w.name + ": expr reads " + id + ", which the function does not declare",
            {
              path: atWatch(w.name) + ".expr",
              subject: w.name,
              found: id,
              allowed: "declared names: " + [...declared].filter(Boolean).join(", "),
              fix: "Read a name the function declares.",
            },
          );
    } else if (!declared.has(w.name))
      fail(
        "A2",
        "watch-undeclared",
        "watch " +
          w.name +
          " is not declared in " +
          (fn.name?.text ?? "the function") +
          "; declared: " +
          [...declared].filter(Boolean).join(", "),
        {
          path: atWatch(w.name),
          subject: w.name,
          found: w.name,
          allowed: "declared names: " + [...declared].filter(Boolean).join(", "),
          fix: "Watch a name the function declares.",
        },
      );
    for (const v of w.overlayVars)
      if (!declared.has(v))
        fail(
          "A2",
          "overlay-undeclared",
          w.name + ": overlay variable " + v + " is not declared in the function",
          {
            path: atWatch(w.name) + ".overlays",
            subject: w.name,
            found: v,
            allowed: "declared names: " + [...declared].filter(Boolean).join(", "),
            fix: "An overlay's var is the index variable the code declares.",
          },
        );
  }

  // A2b: a tracked-only entry has an expression and nothing to draw; detail names are watched.
  for (const w of spec.watch) {
    if (typeof w === "string" || w.draw !== false) continue;
    if (!w.expr)
      fail("A2", "hidden-needs-expr", w.name + ": draw: false needs an expr", {
        path: atWatch(w.name),
        subject: w.name,
        found: "draw: false",
        fix: "Drop draw: false, or give the entry an expr.",
      });
    for (const k of ["as", "overlays", "tones", "label", "emphasis", "hint"] as const)
      if (w[k] !== undefined)
        fail("A2", "hidden-extra", w.name + ": " + k + " has no meaning with draw: false", {
          path: atWatch(w.name) + "." + k,
          subject: w.name,
          found: k,
          allowed: "name and expr only, with draw: false",
          fix: "Remove " + k + " from a tracked-only entry.",
        });
  }
  const watchedNames = new Set(watched.map((w) => w.name));
  for (const [key, note] of Object.entries(spec.notes ?? {}))
    for (const m of (note.detail ?? "").matchAll(/\{([A-Za-z_$][A-Za-z0-9_$]*)\}/g))
      if (!watchedNames.has(m[1] ?? ""))
        fail(
          "A2",
          "detail-name",
          "notes." +
            key +
            ".detail uses {" +
            (m[1] ?? "") +
            "}, which is not a watch entry; the names are " +
            [...watchedNames].join(", "),
          {
            path: "notes." + key + ".detail",
            subject: key,
            found: "{" + (m[1] ?? "") + "}",
            allowed: "the watch names: " + [...watchedNames].join(", "),
            fix: "Cite a name that is in watch.",
          },
        );

  // A4: a loop that changes watched state holds a marker.
  const watchedSet = new Set(
    watched.flatMap((w) => (w.expr ? identifiersOf(w.expr).names : [w.name, ...w.overlayVars])),
  );
  const markerLines = markers.map((m) => m.line);
  // A loop nested inside a loop that holds a marker is covered: the beat comes
  // once per outer iteration, so the inner loop is one beat's worth of work.
  const walk = (node: ts.Node, covered: boolean): void => {
    let inside = covered;
    if (ts.isIterationStatement(node, false)) {
      const first = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
      const last = file.getLineAndCharacterOfPosition(node.end).line + 1;
      const holds = markerLines.some((l) => l > first && l < last);
      const touched = [...mutatedNames(node.statement)].filter((n) => watchedSet.has(n));
      if (touched.length > 0 && !holds && !covered)
        fail(
          "A4",
          "loop-no-marker",
          "the loop on line " +
            String(first) +
            " changes " +
            touched.join(", ") +
            " but holds no `// @step` marker",
          {
            path: "code line " + String(first),
            found: "a loop that changes " + touched.join(", "),
            fix: "Add a `// @step <key>` line inside the loop, after the statement that changes it.",
          },
        );
      inside = covered || holds;
    }
    ts.forEachChild(node, (child) => walk(child, inside));
  };
  walk(fn, false);

  // Collections the code keeps but no watch draws.
  const unwatched = [...keptStructures(source).keys()].filter(
    (n) => !watchedSet.has(n) && !watched.some((w) => w.name === n),
  );
  return { markers, keys, declared: [...declared].filter(Boolean), unwatched, errors, issues };
}
