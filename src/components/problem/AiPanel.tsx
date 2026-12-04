"use client";

import { useEffect, useRef, useState } from "react";

const SPARKLE =
  "M10.2188 2.6875L12 2L12.6562 0.25C12.6875 0.09375 12.8438 0 13 0C13.125 0 13.2812 0.09375 13.3125 0.25L14 2L15.75 2.6875C15.9062 2.71875 16 2.875 16 3C16 3.15625 15.9062 3.3125 15.75 3.34375L14 4L13.3125 5.78125C13.2812 5.90625 13.125 6 13 6C12.8438 6 12.6875 5.90625 12.6562 5.78125L12 4L10.2188 3.34375C10.0938 3.3125 10 3.15625 10 3C10 2.875 10.0938 2.71875 10.2188 2.6875ZM6.40625 2.3125L8.03125 5.875L11.5938 7.5C11.7812 7.59375 11.9062 7.78125 11.9062 7.96875C11.9062 8.15625 11.7812 8.34375 11.5938 8.40625L8.03125 10.0625L6.40625 13.625C6.3125 13.8125 6.125 13.9375 5.9375 13.9375C5.75 13.9375 5.5625 13.8125 5.5 13.625L3.84375 10.0625L0.28125 8.4375C0.09375 8.34375 0 8.15625 0 7.96875C0 7.78125 0.09375 7.59375 0.28125 7.5L3.84375 5.875L5.5 2.3125C5.5625 2.125 5.75 2 5.9375 2C6.125 2 6.3125 2.125 6.40625 2.3125ZM12 12L12.6562 10.25C12.6875 10.0938 12.8438 10 13 10C13.125 10 13.2812 10.0938 13.3125 10.25L14 12L15.75 12.6875C15.9062 12.7188 16 12.875 16 13C16 13.1562 15.9062 13.3125 15.75 13.3438L14 14L13.3125 15.7812C13.2812 15.9062 13.125 16 13 16C12.8438 16 12.6875 15.9062 12.6562 15.7812L12 14L10.2188 13.3438C10.0938 13.3125 10 13.1562 10 13C10 12.875 10.0938 12.7188 10.2188 12.6875L12 12Z";

/** What the panel is for on this page: a new approach here, or a new problem. */
export type AiScope = "approach" | "problem";

const ONLY_ADMIN = "Only the admin can add problems and solution approaches.";

/**
 * LeetLens AI, laid out like leetcode.com's Leet panel: a tab bar (sparkle,
 * name, close), a toolbar row, an empty state centred in the body and the
 * composer pinned to the bottom.
 *
 * Adding a problem or an approach is the admin's job, so anyone else gets the
 * composer disabled and that said plainly. There is no model call yet, so a
 * sent message is answered with one honest line instead of invented text.
 */
interface Turn {
  id: number;
  from: "you" | "ai";
  text: string;
}

interface ProposalView {
  status: "proposal" | "needs-view";
  approaches?: { id: string; label: string; summary: string; beats: number }[];
  fields?: string[];
  examples?: { input: Record<string, string>; result: string }[];
  reason?: string;
  missing?: string;
}

export function AiPanel({
  scope,
  slug,
  onClose,
}: {
  scope: AiScope;
  slug?: string;
  onClose: () => void;
}) {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [saveable, setSaveable] = useState<unknown>(null);
  const [run, setRun] = useState<{ id: number | null; url: string } | null>(null);
  const [landing, setLanding] = useState(false);
  const [asked, setAsked] = useState("");
  const nextId = useRef(1);
  const area = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/me")
      .then((r) => r.json())
      .then((d: { admin?: boolean }) => live && setAdmin(Boolean(d.admin)))
      .catch(() => live && setAdmin(false));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (admin) area.current?.focus();
  }, [admin]);

  const canType = admin === true;
  const hint = canType
    ? scope === "problem"
      ? "Stuck? LeetLens AI adds a new problem. Say its number and title."
      : "Stuck? LeetLens AI adds a new solution approach to this problem."
    : admin === null
      ? "Checking who you are..."
      : ONLY_ADMIN;

  function say(from: Turn["from"], text: string) {
    const id = nextId.current++;
    setTurns((all) => [...all, { id, from, text }]);
  }

  function describe(
    p: ProposalView,
    provider: string,
    model: string,
    attempts: number,
    chainNote = "",
  ): string {
    if (p.status === "needs-view") {
      return (
        "No existing view can draw this. " +
        (p.reason ?? "") +
        (p.missing ? " Missing: " + p.missing : "") +
        (chainNote ? "\n" + provider + "/" + model + " answered. " + chainNote : "")
      );
    }
    const lines = (p.approaches ?? []).map(
      (a, i) => i + 1 + ". " + a.label + " (" + a.id + ", " + a.beats + " beats): " + a.summary,
    );
    const fields = p.fields?.length ? "Inputs: " + p.fields.join(", ") : "";
    const examples = p.examples?.length ? p.examples.length + " worked example(s) proposed" : "";
    return (
      lines.join("\n") +
      (fields ? "\n" + fields : "") +
      (examples ? "\n" + examples : "") +
      "\n\n" +
      provider +
      "/" +
      model +
      " answered in " +
      attempts +
      " call(s). " +
      (chainNote ? chainNote + " " : "") +
      "Nothing is saved until the gates pass."
    );
  }

  async function send() {
    const value = text.trim();
    if (!value || !canType || busy) return;
    say("you", value);
    setAsked(value);
    setText("");
    setBusy(true);
    try {
      const reply = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: scope === "approach" ? slug : undefined, message: value }),
      });
      const data = (await reply.json()) as {
        ok: boolean;
        error?: string;
        provider?: string;
        chainNote?: string;
        model?: string;
        attempts?: number;
        proposal?: ProposalView;
      };
      if (!data.ok || !data.proposal) {
        say(
          "ai",
          (data.error ?? "That call failed.") + (data.chainNote ? "\n" + data.chainNote : ""),
        );
      } else {
        setSaveable(data.proposal.status === "proposal" ? data.proposal : null);
        say(
          "ai",
          describe(
            data.proposal,
            data.provider ?? "?",
            data.model ?? "?",
            data.attempts ?? 1,
            data.chainNote,
          ),
        );
      }
    } catch {
      say("ai", "That call could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!saveable || busy) return;
    setBusy(true);
    try {
      const reply = await fetch("/api/ai/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: scope === "approach" ? slug : undefined,
          proposal: saveable,
          // A new problem has no page and no database row yet, so the words that
          // named it are the only place its number and title come from.
          message: scope === "problem" ? asked : undefined,
        }),
      });
      const data = (await reply.json()) as {
        ok: boolean;
        error?: string;
        runId?: number | null;
        url?: string;
      };
      setLanding(false);
      if (!data.ok) {
        say("ai", data.error ?? "The gate job did not start.");
      } else {
        setRun({ id: data.runId ?? null, url: data.url ?? "" });
        say("ai", "The gates are running in the background. Their run page: " + (data.url ?? ""));
      }
    } catch {
      say("ai", "The gate job could not be started.");
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    if (!run?.id || busy) return;
    setBusy(true);
    try {
      const reply = await fetch("/api/ai/apply?run=" + String(run.id));
      const data = (await reply.json()) as {
        ok: boolean;
        error?: string;
        status?: string;
        conclusion?: string | null;
        stage?: "gates" | "landing" | null;
        reason?: string | null;
      };
      if (!data.ok) {
        say("ai", data.error ?? "That run could not be read.");
      } else if (data.status !== "completed") {
        say("ai", "Still running (" + (data.status ?? "queued") + ").");
      } else if (data.conclusion === "success") {
        setLanding(false);
        say(
          "ai",
          "The gates passed and the change is on main. It shows on the problem page once the site rebuilds.",
        );
      } else if (data.stage === "landing") {
        setLanding(true);
        say(
          "ai",
          "The work passed the gates, but it could not land on main: someone else's push got there first. Nothing was saved and the repo is untouched. Retry sends the same proposal through the gates again.",
        );
      } else {
        setLanding(false);
        say(
          "ai",
          "The gates rejected it, so nothing was saved and the repo is untouched." +
            (data.reason
              ? " The gate said: " + data.reason
              : " The run page has the gate's own message: " + run.url),
        );
      }
    } catch {
      say("ai", "That run could not be read.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ai-panel" aria-label="LeetLens AI">
      <div className="work__tabs work__tabs--solo ai-panel__tabs">
        <span className="ai-panel__tab">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
            <defs>
              <linearGradient
                id="ai-panel-sparkle"
                x1="0.5"
                y1="3"
                x2="28"
                y2="15.5"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#AF52DE" />
                <stop offset="1" stopColor="#007AFF" />
              </linearGradient>
            </defs>
            <path fill="url(#ai-panel-sparkle)" d={SPARKLE} />
          </svg>
          <span>LeetLens AI</span>
          <button
            type="button"
            className="ai-panel__close"
            aria-label="Close LeetLens AI"
            title="Close"
            onClick={onClose}
          >
            <svg
              viewBox="0 0 10 10"
              width="9"
              height="9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M1 1l8 8M9 1L1 9" />
            </svg>
          </button>
        </span>
      </div>
      <div className="ai-panel__bar">
        <button
          type="button"
          className="ai-panel__discard"
          title="Discard this draft"
          onClick={() => {
            setText("");
            setTurns([]);
            if (canType) area.current?.focus();
          }}
        >
          Discard
        </button>
      </div>
      <div className="ai-panel__body">
        {turns.length === 0 ? (
          <div className="ai-panel__empty">
            <p className="ai-panel__emoji" aria-hidden="true">
              😎
            </p>
            <p className="ai-panel__hint">{hint}</p>
          </div>
        ) : (
          <div className="ai-panel__thread">
            {turns.map((turn) => (
              <p
                key={turn.id}
                className={
                  turn.from === "you" ? "ai-panel__msg ai-panel__msg--you" : "ai-panel__msg"
                }
              >
                {turn.text}
              </p>
            ))}
            {busy ? <p className="ai-panel__msg">Working...</p> : null}
            {saveable ? (
              <button type="button" className="ai-panel__save" onClick={save} disabled={busy}>
                Save it through the gates
              </button>
            ) : null}
            {run?.id ? (
              <button type="button" className="ai-panel__save" onClick={check} disabled={busy}>
                Check the run
              </button>
            ) : null}
            {landing && saveable ? (
              <button type="button" className="ai-panel__save" onClick={save} disabled={busy}>
                Retry the save
              </button>
            ) : null}
          </div>
        )}
      </div>
      <div className="ai-panel__composer">
        <div className={canType ? "ai-panel__box" : "ai-panel__box ai-panel__box--off"}>
          <textarea
            ref={area}
            className="ai-panel__input"
            rows={3}
            value={text}
            disabled={!canType}
            placeholder={canType ? "Shift+Enter to insert a line break." : ONLY_ADMIN}
            aria-label="Message LeetLens AI"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <div className="ai-panel__row">
            <button
              type="button"
              className="ai-panel__send"
              aria-label="Send"
              title="Send"
              disabled={!canType || !text.trim()}
              onClick={send}
            >
              <svg
                viewBox="0 0 384 512"
                width="9"
                height="12"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2V448c0 17.7 14.3 32 32 32s32-14.3 32-32V141.2L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
