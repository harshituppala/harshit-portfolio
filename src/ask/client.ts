import { localAsk } from "./local";
import {
  AskError,
  type AskReply,
  type AskTransport,
  type Persona,
} from "./types";

const baseUrl = (import.meta.env?.VITE_ASK_URL ?? "").replace(/\/+$/, "");

export const isMock = baseUrl === "";

export const MAX_QUESTION_LENGTH = 500;

// The backend only needs recent context, so older turns are dropped.
const HISTORY_TURNS = 6;

const TIMEOUT_MS = 20000;

function isReply(value: unknown): value is AskReply {
  if (!value || typeof value !== "object") return false;
  const reply = value as Record<string, unknown>;
  return (
    (reply.audio === undefined || typeof reply.audio === "string") &&
    typeof reply.answer === "string" &&
    typeof reply.refused === "boolean" &&
    Array.isArray(reply.citations) &&
    reply.citations.every(
      (c) =>
        c &&
        typeof c === "object" &&
        typeof (c as Record<string, unknown>).id === "string" &&
        typeof (c as Record<string, unknown>).topic === "string" &&
        typeof (c as Record<string, unknown>).quote === "string",
    )
  );
}

type Options = {
  // Ask for the answer as audio too. Checked on each question, so turning
  // the sound off takes effect straight away.
  speak?: () => boolean;
};

const httpAsk =
  (persona: Persona, options: Options): AskTransport =>
  async (question, history, signal) => {
    const timeout = new AbortController();
    const timer = window.setTimeout(() => timeout.abort(), TIMEOUT_MS);
    const onAbort = () => timeout.abort();
    signal.addEventListener("abort", onAbort);

    try {
      let response: Response;
      try {
        response = await fetch(`${baseUrl}/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            history: history.slice(-HISTORY_TURNS),
            persona,
            speak: options.speak?.() ?? false,
          }),
          signal: timeout.signal,
        });
      } catch {
        throw new AskError("network");
      }

      if (response.status === 400) throw new AskError("invalid");
      if (response.status === 429) throw new AskError("throttled");
      if (!response.ok) throw new AskError("unavailable");

      const body: unknown = await response.json().catch(() => null);
      if (!isReply(body)) throw new AskError("unavailable");
      return body;
    } finally {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
    }
  };

// If the live backend is down or unreachable, answer from the notes in the
// browser instead. Being throttled still shows as an error.
const httpWithFallback =
  (persona: Persona, options: Options): AskTransport =>
  async (question, history, signal) => {
    try {
      return await httpAsk(persona, options)(question, history, signal);
    } catch (error) {
      const fallback =
        !signal.aborted &&
        error instanceof AskError &&
        (error.kind === "unavailable" || error.kind === "network");
      if (fallback) return localAsk(persona)(question, history, signal);
      throw error;
    }
  };

export function askAs(persona: Persona, options: Options = {}): AskTransport {
  return isMock ? localAsk(persona) : httpWithFallback(persona, options);
}
