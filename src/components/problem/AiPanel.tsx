"use client";

import { useEffect, useRef, useState } from "react";

const SPARKLE =
  "M10.2188 2.6875L12 2L12.6562 0.25C12.6875 0.09375 12.8438 0 13 0C13.125 0 13.2812 0.09375 13.3125 0.25L14 2L15.75 2.6875C15.9062 2.71875 16 2.875 16 3C16 3.15625 15.9062 3.3125 15.75 3.34375L14 4L13.3125 5.78125C13.2812 5.90625 13.125 6 13 6C12.8438 6 12.6875 5.90625 12.6562 5.78125L12 4L10.2188 3.34375C10.0938 3.3125 10 3.15625 10 3C10 2.875 10.0938 2.71875 10.2188 2.6875ZM6.40625 2.3125L8.03125 5.875L11.5938 7.5C11.7812 7.59375 11.9062 7.78125 11.9062 7.96875C11.9062 8.15625 11.7812 8.34375 11.5938 8.40625L8.03125 10.0625L6.40625 13.625C6.3125 13.8125 6.125 13.9375 5.9375 13.9375C5.75 13.9375 5.5625 13.8125 5.5 13.625L3.84375 10.0625L0.28125 8.4375C0.09375 8.34375 0 8.15625 0 7.96875C0 7.78125 0.09375 7.59375 0.28125 7.5L3.84375 5.875L5.5 2.3125C5.5625 2.125 5.75 2 5.9375 2C6.125 2 6.3125 2.125 6.40625 2.3125ZM12 12L12.6562 10.25C12.6875 10.0938 12.8438 10 13 10C13.125 10 13.2812 10.0938 13.3125 10.25L14 12L15.75 12.6875C15.9062 12.7188 16 12.875 16 13C16 13.1562 15.9062 13.3125 15.75 13.3438L14 14L13.3125 15.7812C13.2812 15.9062 13.125 16 13 16C12.8438 16 12.6875 15.9062 12.6562 15.7812L12 14L10.2188 13.3438C10.0938 13.3125 10 13.1562 10 13C10 12.875 10.0938 12.7188 10.2188 12.6875L12 12Z";

interface Message {
  id: number;
  from: "you" | "ai";
  text: string;
}

/**
 * The AI panel, laid out like leetcode.com's: a third column with a tab bar
 * (sparkle, name, close), a toolbar row for "new chat" and history, an empty
 * state centred in the body and the composer pinned to the bottom. There is no
 * model behind it yet, so a sent message gets one plain line saying so.
 */
export function AiPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement | null>(null);
  const end = useRef<HTMLDivElement | null>(null);
  const next = useRef(1);

  useEffect(() => {
    area.current?.focus();
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function send() {
    const value = text.trim();
    if (!value) return;
    const id = next.current++;
    setMessages((all) => [
      ...all,
      { id, from: "you", text: value },
      { id: next.current++, from: "ai", text: "AI help is not available yet." },
    ]);
    setText("");
  }

  return (
    <section className="ai-panel" aria-label="AI">
      <div className="work__tabs work__tabs--solo ai-panel__tabs">
        <span className="ai-panel__tab">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="ai-panel-sparkle" x1="0.5" y1="3" x2="28" y2="15.5" gradientUnits="userSpaceOnUse">
                <stop stopColor="#AF52DE" />
                <stop offset="1" stopColor="#007AFF" />
              </linearGradient>
            </defs>
            <path fill="url(#ai-panel-sparkle)" d={SPARKLE} />
          </svg>
          <span>AI</span>
          <button type="button" className="ai-panel__close" aria-label="Close AI panel" title="Close" onClick={onClose}>
            <svg viewBox="0 0 10 10" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <path d="M1 1l8 8M9 1L1 9" />
            </svg>
          </button>
        </span>
      </div>
      <div className="ai-panel__bar">
        <button
          type="button"
          className="ai-panel__tool"
          aria-label="New chat"
          title="New chat"
          onClick={() => {
            setMessages([]);
            setText("");
            area.current?.focus();
          }}
        >
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M6 1v10M1 6h10" />
          </svg>
        </button>
        <button type="button" className="ai-panel__tool" aria-label="History" title="No history yet" disabled>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
            <path d="M12 7v5l3 2" />
          </svg>
        </button>
      </div>
      <div className="ai-panel__body">
        {messages.length === 0 ? (
          <div className="ai-panel__empty">
            <p className="ai-panel__emoji" aria-hidden="true">
              😎
            </p>
            <p className="ai-panel__hint">Stuck? AI help is not available yet.</p>
          </div>
        ) : (
          <div className="ai-panel__thread">
            {messages.map((m) => (
              <p key={m.id} className={m.from === "you" ? "ai-panel__msg ai-panel__msg--you" : "ai-panel__msg"}>
                {m.text}
              </p>
            ))}
            <div ref={end} />
          </div>
        )}
      </div>
      <div className="ai-panel__composer">
        <div className="ai-panel__box">
          <textarea
            ref={area}
            className="ai-panel__input"
            rows={3}
            value={text}
            placeholder="Shift+Enter to insert a line break."
            aria-label="Message"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <div className="ai-panel__row">
            <button type="button" className="ai-panel__send" aria-label="Send" title="Send" disabled={!text.trim()} onClick={send}>
              <svg viewBox="0 0 384 512" width="9" height="12" fill="currentColor" aria-hidden="true">
                <path d="M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2V448c0 17.7 14.3 32 32 32s32-14.3 32-32V141.2L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
