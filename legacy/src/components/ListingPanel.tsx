import { useState } from "react";
import { stripMarker, type Plan } from "../lib/plan";
import type { Step } from "../lib/trace";
import { diffMask, lostMarkers, toFilePayload } from "../lib/listing";

export interface ListingPanelProps {
  plan: Plan;
  /** The step on screen, so the active line stays highlighted while editing. */
  step: Step;
  /** Edited lines, or null while nothing differs. Omit to keep the edit local. */
  draft?: string[] | null;
  onDraft?: (lines: string[] | null) => void;
}

/**
 * The shown listing, and a place to type over it.
 *
 * The text here is display-only: nothing runs it and nothing saves it. An edit
 * is scratch for exactly that reason, and the bar says so for as long as any
 * line differs; a reload is the only thing that ends it. What leaves the page is
 * the copy button's payload, which is the demo file's own array literal.
 */
export function ListingPanel({
  plan,
  step,
  draft: draftProp,
  onDraft: onDraftProp,
}: ListingPanelProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localDraft, setLocalDraft] = useState<string[] | null>(null);

  const draft = draftProp === undefined ? localDraft : draftProp;
  const onDraft = onDraftProp ?? setLocalDraft;

  const committed = plan.display ? plan.display.code : plan.code;
  const declaration = plan.display?.declaration ?? "const CSHARP = [";
  const language = plan.display ? plan.display.language : "js";
  const lines = draft ?? committed;
  const changed = diffMask(committed, lines);
  const changedCount = changed.filter(Boolean).length;
  const lost = lostMarkers(committed, lines);
  const scratch = draft !== null;

  const update = (index: number, value: string) => {
    const next = lines.slice();
    next[index] = value;
    // Typing a line back to what it was ends the scratch state by itself.
    onDraft(next.every((line, at) => line === committed[at]) ? null : next);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toFilePayload(lines, declaration));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div>
      <div className="code-bar">
        <button
          type="button"
          className="code-toggle"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          data-testid="code-toggle"
        >
          <span>{open ? "\u25be" : "\u25b8"}</span>
          {open ? "hide" : "show"} {language} source
        </button>

        {scratch ? (
          <span className="scratch" data-testid="scratch-badge">
            scratch, not saved, a reload loses it
            {changedCount > 0
              ? " \u00b7 " +
                String(changedCount) +
                (changedCount === 1 ? " line" : " lines") +
                " changed"
              : ""}
          </span>
        ) : null}

        {open ? (
          <div className="code-bar__actions">
            <button
              type="button"
              className={editing ? "chip chip-btn chip--on" : "chip chip-btn"}
              aria-pressed={editing}
              onClick={() => setEditing((value) => !value)}
              data-testid="code-edit"
            >
              {editing ? "done" : "edit"}
            </button>
            <button type="button" className="chip chip-btn" onClick={copy} data-testid="code-copy">
              {copied ? "copied" : "copy for the file"}
            </button>
            <button
              type="button"
              className="chip chip-btn"
              onClick={() => onDraft(null)}
              disabled={!scratch}
              data-testid="code-reset"
            >
              reset
            </button>
          </div>
        ) : null}
      </div>

      {lost.length > 0 ? (
        <p className="code-warn" data-testid="marker-warning">
          {String(lost.length)} line{lost.length === 1 ? "" : "s"} lost the @js marker that ties
          {" it "}to the executed line, so a paste will not highlight there.
        </p>
      ) : null}

      {open ? (
        <div className="panel mt-3">
          <pre className="code">
            {lines.map((raw, lineIdx) => {
              const { text, jsLine } = stripMarker(raw);
              // A displayed line mirrors the executed line its marker names;
              // without a marker the line is its own, since `code` is what ran.
              const active = (jsLine ?? lineIdx + 1) === step.line;
              const classes = ["code__line"];
              if (active) classes.push("code__line--active");
              if (changed[lineIdx]) classes.push("code__line--changed");
              return (
                <div
                  key={lineIdx}
                  className={classes.join(" ")}
                  data-testid={active ? "code-active" : "code-line"}
                >
                  <span className="code__ln">{lineIdx + 1}</span>
                  {editing ? (
                    <input
                      className="code__edit"
                      value={lines[lineIdx]}
                      spellCheck={false}
                      autoComplete="off"
                      aria-label={"line " + String(lineIdx + 1)}
                      data-testid={"code-edit-" + String(lineIdx)}
                      onChange={(event) => update(lineIdx, event.target.value)}
                    />
                  ) : (
                    <span>{text}</span>
                  )}
                  {changed[lineIdx] ? (
                    <span
                      className="code__diff"
                      aria-label="changed"
                      data-testid={"code-changed-" + String(lineIdx)}
                    />
                  ) : null}
                </div>
              );
            })}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
