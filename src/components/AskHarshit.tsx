import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { askAs, MAX_QUESTION_LENGTH } from "../ask/client";
import {
  AskError,
  type AskFailure,
  type AskReply,
  type AskTransport,
  type Citation,
  type Turn,
} from "../ask/types";
import type { Voice } from "../ask/voices";
import type { KelpMood } from "../kelp/mood";
import { KelpScene } from "./KelpScene";
import type { BeamSignal } from "./Lighthouse";

const NO_INSET = { right: 0, bottom: 0 };

type Exchange = {
  id: number;
  question: string;
  state: "pending" | "answered" | "failed";
  reply?: AskReply;
  failure?: AskFailure;
};

function failureText(kind: AskFailure, name: string) {
  switch (kind) {
    case "throttled":
      return `${name} is getting more questions than it can take right now. Try again in a minute.`;
    case "unavailable":
      return `${name} is offline at the moment. The rest of this page still works.`;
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
// they fit, otherwise show the start of the exchange. On Kelp's page the
// conversation scrolls inside its panel, so this works on whichever box
// actually scrolls.
function reveal(item: HTMLElement | undefined, form: HTMLElement | null) {
  if (!item || !form) return;
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  const span =
    form.getBoundingClientRect().bottom - item.getBoundingClientRect().top;
  const panel = item.closest<HTMLElement>(".kelp-panel");
  const room =
    panel && panel.scrollHeight > panel.clientHeight
      ? panel.clientHeight
      : window.innerHeight;
  if (span + 48 <= room) form.scrollIntoView({ block: "nearest", behavior });
  else item.scrollIntoView({ block: "start", behavior });
}

export function AskHarshit({
  email,
  voice,
  onSignal,
  onAnswer,
  speaking = false,
  inset = NO_INSET,
  stage,
  transport,
}: {
  email: string;
  voice: Voice;
  onSignal?: (signal: BeamSignal) => void;
  // Called once for each answer, so the page can read it aloud.
  onAnswer?: (reply: AskReply) => void;
  // Kelp's page only: is the answer being read aloud, and how wide is the
  // chat panel Kelp has to stay clear of.
  speaking?: boolean;
  inset?: { right: number; bottom: number };
  // Where to draw Kelp's scene. It has to sit outside the chat panel, or the
  // panel's own layer would put the scene on top of the conversation.
  stage?: HTMLElement | null;
  // Swappable so a voice front end can share the same backend call later.
  transport?: AskTransport;
}) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const [idea, setIdea] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const answerRefs = useRef(new Map<number, HTMLElement>());
  const itemRefs = useRef(new Map<number, HTMLElement>());
  const pending = useRef<AbortController | null>(null);
  const signalled = useRef(0);
  const nextId = useRef(1);

  const busy = exchanges.some((e) => e.state === "pending");
  const asked = new Set(exchanges.map((e) => e.question));
  const suggestions = voice.suggestions.filter((q) => !asked.has(q));
  const send = useMemo(
    () => transport ?? askAs(voice.persona),
    [transport, voice.persona],
  );
  const signal = useRef(onSignal);
  signal.current = onSignal;
  const answered = useRef(onAnswer);
  answered.current = onAnswer;
  const latest = exchanges[exchanges.length - 1];
  const mood = kelpMood(latest, draft);

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (!idea) return;
    const timer = window.setTimeout(() => setIdea(null), 9000);
    return () => window.clearTimeout(timer);
  }, [idea]);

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
    if (latest.state === "answered" && latest.reply) {
      answered.current?.(latest.reply);
    }
    signal.current?.({
      phase: latest.state === "answered" ? "answered" : "error",
      key: latest.id,
      target: answerRefs.current.get(latest.id) ?? null,
    });
    reveal(item, formRef.current);
  }, [exchanges]);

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
    setIdea(null);
    signal.current?.({ phase: "thinking", key: id, target: null });

    const controller = new AbortController();
    pending.current = controller;
    try {
      const reply = await send(question, past, controller.signal);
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
    setIdea(null);
    inputRef.current?.focus();
    void submit(question);
  }

  // Poking Kelp gets a question idea it hasn't been asked yet.
  function offerIdea() {
    const all = [...voice.suggestions, ...voice.ideas];
    const fresh = all.filter((q) => !asked.has(q) && q !== idea);
    const pool = fresh.length ? fresh : all;
    setIdea(pool[Math.floor(Math.random() * pool.length)]);
  }

  return (
    <div className="ask">
      {voice.persona === "kelp" &&
        stage &&
        createPortal(
          <KelpScene
            mood={mood}
            beat={latest?.id ?? 0}
            speaking={speaking}
            inset={inset}
            watch={inputRef}
            idea={idea}
            onPoke={offerIdea}
            onAskIdea={() => {
              if (idea) askSuggestion(idea);
            }}
          />,
          stage,
        )}
      <ol
        className="ask-log"
        role="log"
        aria-live="polite"
        aria-label={voice.logLabel}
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
                <p className="exchange-wait">{voice.waiting}</p>
              )}
              {exchange.state === "answered" && exchange.reply && (
                <Answer reply={exchange.reply} email={email} voice={voice} />
              )}
              {exchange.state === "failed" && exchange.failure && (
                <div className="exchange-failure">
                  <p>{failureText(exchange.failure, voice.name)}</p>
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
          {voice.inputLabel}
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
            exchanges.length ? "Ask something else" : voice.placeholder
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

function kelpMood(latest: Exchange | undefined, draft: string): KelpMood {
  if (latest?.state === "pending") return "thinking";
  if (draft.trim()) return "listening";
  if (latest?.state !== "answered" || !latest.reply) return "idle";
  if (latest.reply.refused) return "declined";
  return latest.reply.citations.length > 0 ? "found" : "empty";
}

function Answer({
  reply,
  email,
  voice,
}: {
  reply: AskReply;
  email: string;
  voice: Voice;
}) {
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
        <p className="answer-speaker">{voice.speaker}</p>
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {reply.refused && (
          <p className="answer-handoff">
            {voice.handoff} <a href={`mailto:${email}`}>{email}</a>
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
