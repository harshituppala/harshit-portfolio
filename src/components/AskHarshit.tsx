import { useEffect, useRef, useState, type FormEvent } from "react";
import { askAs, MAX_QUESTION_LENGTH } from "../ask/client";
import {
  AskError,
  type AskFailure,
  type AskReply,
  type AskTransport,
  type Citation,
  type Turn,
} from "../ask/types";
import type { BeamSignal } from "./Lighthouse";

const askHarshit = askAs("harshit");

const SUGGESTIONS = [
  "What did you get wrong, and how did you find out?",
  "How do you keep an AI agent from doing something it shouldn't?",
  "What does CHAOSLAB catch that a pass rate hides?",
  "What did you work on at Zump?",
  "What kind of team are you looking for?",
];

type Exchange = {
  id: number;
  question: string;
  state: "pending" | "answered" | "failed";
  reply?: AskReply;
  failure?: AskFailure;
};

function failureText(kind: AskFailure) {
  switch (kind) {
    case "throttled":
      return "Ask Harshit is getting more questions than it can take right now. Try again in a minute.";
    case "unavailable":
      return "Ask Harshit is offline at the moment. The rest of this page still works.";
    case "invalid":
      return `That question couldn't be sent. Keep it under ${MAX_QUESTION_LENGTH} characters and try again.`;
    default:
      return "The question didn't go through. Check your connection and try again.";
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Bring the newest exchange and the question box into view together when
// they fit on screen, otherwise show the start of the exchange.
function reveal(item: HTMLElement | undefined, form: HTMLElement | null) {
  if (!item || !form) return;
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  const top = item.getBoundingClientRect().top;
  const bottom = form.getBoundingClientRect().bottom;
  const room = window.innerHeight;
  if (bottom - top + 48 <= room) {
    if (bottom + 24 > room) {
      window.scrollBy({ top: bottom + 24 - room, behavior });
    } else if (top < 0) {
      window.scrollBy({ top: top - 24, behavior });
    }
  } else {
    item.scrollIntoView({ block: "start", behavior });
  }
}

export function AskHarshit({
  email,
  onSignal,
  transport = askHarshit,
}: {
  email: string;
  onSignal: (signal: BeamSignal) => void;
  // Swappable so a voice front end can share the same backend call later.
  transport?: AskTransport;
}) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const answerRefs = useRef(new Map<number, HTMLElement>());
  const itemRefs = useRef(new Map<number, HTMLElement>());
  const pending = useRef<AbortController | null>(null);
  const signalled = useRef(0);
  const nextId = useRef(1);

  const busy = exchanges.some((e) => e.state === "pending");
  const asked = new Set(exchanges.map((e) => e.question));
  const suggestions = SUGGESTIONS.filter((q) => !asked.has(q));

  useEffect(() => () => pending.current?.abort(), []);

  // Tell the lighthouse what happened, once per settled exchange.
  useEffect(() => {
    const latest = exchanges[exchanges.length - 1];
    if (!latest) return;
    const item = itemRefs.current.get(latest.id);
    if (latest.state === "pending") {
      reveal(item, formRef.current);
      return;
    }
    if (signalled.current === latest.id) return;
    signalled.current = latest.id;
    onSignal({
      phase: latest.state === "answered" ? "answered" : "error",
      key: latest.id,
      target: answerRefs.current.get(latest.id) ?? null,
    });
    reveal(item, formRef.current);
  }, [exchanges, onSignal]);

  function history(): Turn[] {
    return exchanges.flatMap((e) =>
      e.state === "answered" && e.reply
        ? [
            { role: "user" as const, text: e.question },
            { role: "assistant" as const, text: e.reply.answer },
          ]
        : [],
    );
  }

  function update(id: number, changes: Partial<Exchange>) {
    setExchanges((list) =>
      list.map((e) => (e.id === id ? { ...e, ...changes } : e)),
    );
  }

  async function submit(raw: string, replaceId?: number) {
    const question = raw.trim().slice(0, MAX_QUESTION_LENGTH);
    if (!question || busy) return;

    const id = nextId.current++;
    const past = history();
    setExchanges((list) => [
      ...list.filter((e) => e.id !== replaceId),
      { id, question, state: "pending" },
    ]);
    setDraft("");
    onSignal({ phase: "thinking", key: id, target: null });

    const controller = new AbortController();
    pending.current = controller;
    try {
      const reply = await transport(question, past, controller.signal);
      update(id, { state: "answered", reply });
    } catch (error) {
      if (controller.signal.aborted) return;
      const failure = error instanceof AskError ? error.kind : "network";
      update(id, { state: "failed", failure });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(draft);
  }

  function askSuggestion(question: string) {
    inputRef.current?.focus();
    void submit(question);
  }

  return (
    <div className="ask">
      <ol
        className="ask-log"
        role="log"
        aria-live="polite"
        aria-label="Conversation with Harshit's AI"
        hidden={exchanges.length === 0}
      >
        {exchanges.map((exchange) => (
          <li
            key={exchange.id}
            className={`exchange is-${exchange.state}`}
            ref={(el) => {
              if (el) itemRefs.current.set(exchange.id, el);
              else itemRefs.current.delete(exchange.id);
            }}
          >
            <p className="exchange-question">
              <span className="visually-hidden">You asked: </span>
              {exchange.question}
            </p>
            <div
              className="exchange-answer"
              ref={(el) => {
                if (el) answerRefs.current.set(exchange.id, el);
                else answerRefs.current.delete(exchange.id);
              }}
            >
              {exchange.state === "pending" && (
                <p className="exchange-wait">
                  Looking through Harshit&apos;s notes
                </p>
              )}
              {exchange.state === "answered" && exchange.reply && (
                <Answer reply={exchange.reply} email={email} />
              )}
              {exchange.state === "failed" && exchange.failure && (
                <div className="exchange-failure">
                  <p>{failureText(exchange.failure)}</p>
                  <p>
                    You can also email Harshit at{" "}
                    <a href={`mailto:${email}`}>{email}</a>.
                  </p>
                  {exchange.failure !== "invalid" && (
                    <button
                      type="button"
                      className="quiet-button"
                      onClick={() =>
                        void submit(exchange.question, exchange.id)
                      }
                    >
                      Ask again
                    </button>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      <form ref={formRef} className="ask-form" onSubmit={onSubmit}>
        <label className="visually-hidden" htmlFor="ask-input">
          Your question for Harshit&apos;s AI
        </label>
        <input
          ref={inputRef}
          id="ask-input"
          className="ask-input"
          type="text"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={MAX_QUESTION_LENGTH}
          placeholder={
            exchanges.length ? "Ask something else" : "Ask me something"
          }
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          className="ask-send"
          type="submit"
          aria-disabled={busy || !draft.trim()}
        >
          Ask
        </button>
      </form>

      {suggestions.length > 0 && (
        <div className="ask-suggestions">
          <p id="suggestions-label" className="ask-suggestions-label">
            {exchanges.length ? "Or try" : "Try one of these"}
          </p>
          <ul aria-labelledby="suggestions-label">
            {suggestions.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  className="suggestion"
                  aria-disabled={busy}
                  onClick={() => !busy && askSuggestion(question)}
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Answer({ reply, email }: { reply: AskReply; email: string }) {
  const paragraphs = reply.answer
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  // Group quotes under their topic so a topic is named once.
  const seen = new Set<string>();
  const notes: { topic: string; quotes: Citation[] }[] = [];
  for (const c of reply.citations) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const group = notes.find((n) => n.topic === c.topic);
    if (group) group.quotes.push(c);
    else notes.push({ topic: c.topic, quotes: [c] });
  }

  return (
    <div className={notes.length ? "answer has-notes" : "answer"}>
      <div className="answer-text">
        <p className="answer-speaker">Harshit&apos;s AI</p>
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {reply.refused && (
          <p className="answer-handoff">
            Ask the real Harshit: <a href={`mailto:${email}`}>{email}</a>
          </p>
        )}
      </div>
      {notes.length > 0 && (
        <aside
          className="answer-notes"
          aria-label="Where this answer came from"
        >
          <p className="answer-notes-title">From Harshit&apos;s notes</p>
          <ul>
            {notes.map((note) => (
              <li key={note.topic} className="note">
                <p className="note-topic">{note.topic}</p>
                {note.quotes.map((c) => (
                  <blockquote key={c.id} className="note-quote">
                    <p>{c.quote}</p>
                  </blockquote>
                ))}
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
