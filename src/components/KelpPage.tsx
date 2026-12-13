import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { askAs, MAX_QUESTION_LENGTH } from "../ask/client";
import {
  AskError,
  type AskFailure,
  type AskReply,
  type Turn,
} from "../ask/types";
import { profile } from "../data/portfolio";
import { canListen, listen, type Listening } from "../kelp/listen";
import type { KelpMood } from "../kelp/mood";
import { captionLines, play, type Playback } from "../kelp/voice";
import { KelpScene } from "./KelpScene";

const SOUND_KEY = "kelp-sound";
const HISTORY_TURNS = 6;

const HELLO =
  "Hi, I'm Kelp, Harshit's puffin. I'm an AI, and I know a lot about him. Ask me anything, out loud or by typing.";

const SUGGESTIONS = [
  "What did Harshit build at Zump?",
  "What does CHAOSLAB check?",
  "How does mcp-proxy stop prompt injection?",
  "Who are you, Kelp?",
];

// Kelp offers one of these when someone taps it.
const IDEAS = [
  ...SUGGESTIONS,
  "Tell me about ATLAS.",
  "What is ZeroSheet?",
  "What is he looking for in his first job?",
  "What went wrong on a project, and what did he learn?",
  "How does he feel about AI?",
  "Why did he pick computer science?",
  "What is he up to right now?",
  "What's his favourite language?",
  "What does he do outside work?",
  "Why is there a puffin here?",
];

// What Kelp says after each fish.
const THANKS = [
  "Ooh, capelin. Thank you!",
  "Another one? You're spoiling me.",
  "Okay, I'm stuffed. Ask me something about Harshit.",
];
const ONE_MORE = "Fine, one more. Don't tell Harshit.";

type Exchange = {
  id: number;
  question: string;
  state: "pending" | "answered" | "failed";
  reply?: AskReply;
  failure?: AskFailure;
};

function soundWanted() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

function failureText(kind: AskFailure) {
  switch (kind) {
    case "throttled":
      return "Too many people are talking to me at once. Try me again in a minute.";
    case "unavailable":
      return "I can't get my thoughts together right now. Try again in a bit.";
    case "invalid":
      return `That's a bit long for me. Keep it under ${MAX_QUESTION_LENGTH} characters.`;
    default:
      return "I didn't catch that. Check your connection and try again.";
  }
}

function moodFor(
  latest: Exchange | undefined,
  draft: string,
  hearing: boolean,
): KelpMood {
  if (latest?.state === "pending") return "thinking";
  if (hearing || draft.trim()) return "listening";
  if (latest?.state !== "answered" || !latest.reply) return "idle";
  if (latest.reply.refused) return "declined";
  return latest.reply.citations.length > 0 ? "found" : "empty";
}

export function KelpPage() {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const [sound, setSound] = useState(soundWanted);
  const [speaking, setSpeaking] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  const [showSources, setShowSources] = useState(false);
  const [idea, setIdea] = useState<string | null>(null);
  const [hearing, setHearing] = useState(false);
  const [micNote, setMicNote] = useState("");
  const [feeds, setFeeds] = useState(0);
  const [remark, setRemark] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [inset, setInset] = useState({ right: 0, bottom: 0 });
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const playback = useRef<Playback | null>(null);
  const listening = useRef<Listening | null>(null);
  const pending = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const mic = useMemo(canListen, []);
  const ask = useMemo(
    () => askAs("kelp", { speak: () => soundRef.current }),
    [],
  );

  const latest = exchanges[exchanges.length - 1];
  const busy = latest?.state === "pending";
  const mood = moodFor(latest, draft, hearing);
  const asked = new Set(exchanges.map((e) => e.question));
  const suggestions = SUGGESTIONS.filter((q) => !asked.has(q)).slice(0, 3);
  const reply = latest?.reply;
  const lines = useMemo(
    () => (reply ? captionLines(reply.answer) : []),
    [reply],
  );

  useEffect(
    () => () => {
      pending.current?.abort();
      playback.current?.stop();
      listening.current?.stop();
    },
    [],
  );

  // Keep Kelp above the captions and the question bar.
  useEffect(() => {
    const el = bottomRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setInset({ right: 0, bottom: Math.round(el.offsetHeight * 0.8) }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!remark) return;
    const timer = window.setTimeout(() => setRemark(null), 3500);
    return () => window.clearTimeout(timer);
  }, [remark]);

  // If nobody has asked anything after a while, Kelp suggests something.
  const quiet = exchanges.length === 0;
  useEffect(() => {
    if (!quiet) return;
    const timer = window.setTimeout(() => {
      setIdea((current) => current ?? SUGGESTIONS[1]);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [quiet]);

  useEffect(() => {
    if (!idea) return;
    const timer = window.setTimeout(() => setIdea(null), 9000);
    return () => window.clearTimeout(timer);
  }, [idea]);

  const speak = useCallback((answer: AskReply) => {
    playback.current?.stop();
    if (!answer.audio || !soundRef.current) return;
    playback.current = play(answer.audio, captionLines(answer.answer), {
      onLine: setLine,
      onStart: () => setSpeaking(true),
      onEnd: () => {
        setSpeaking(false);
        setLine(null);
      },
    });
  }, []);

  function history(): Turn[] {
    return exchanges
      .flatMap((e) =>
        e.state === "answered" && e.reply
          ? [
              { role: "user" as const, text: e.question },
              { role: "assistant" as const, text: e.reply.answer },
            ]
          : [],
      )
      .slice(-HISTORY_TURNS);
  }

  async function submit(raw: string) {
    const question = raw.trim().slice(0, MAX_QUESTION_LENGTH);
    if (!question || busy) return;
    playback.current?.stop();
    const id = nextId.current++;
    const past = history();
    setExchanges((list) => [...list, { id, question, state: "pending" }]);
    setDraft("");
    setIdea(null);
    setShowSources(false);

    const controller = new AbortController();
    pending.current = controller;
    try {
      const answer = await ask(question, past, controller.signal);
      setExchanges((list) =>
        list.map((e) =>
          e.id === id ? { ...e, state: "answered", reply: answer } : e,
        ),
      );
      speak(answer);
    } catch (error) {
      if (controller.signal.aborted) return;
      const failure = error instanceof AskError ? error.kind : "network";
      setExchanges((list) =>
        list.map((e) => (e.id === id ? { ...e, state: "failed", failure } : e)),
      );
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(draft);
  }

  function toggleMic() {
    if (listening.current) {
      listening.current.stop();
      return;
    }
    playback.current?.stop();
    setMicNote("");
    listening.current = listen({
      onHeard: setDraft,
      onDone: (text) => {
        listening.current = null;
        setHearing(false);
        if (text) void submit(text);
      },
      onError: (reason) => {
        listening.current = null;
        setHearing(false);
        setMicNote(
          reason === "blocked"
            ? "The mic is blocked for this page. You can allow it in your browser, or type instead."
            : "I couldn't hear that. Try again, or type it.",
        );
      },
    });
    setHearing(Boolean(listening.current));
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    if (!next) playback.current?.stop();
    try {
      window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      // Private browsing: the choice lasts until the page closes.
    }
  }

  function offerIdea() {
    const fresh = IDEAS.filter((q) => !asked.has(q) && q !== idea);
    const pool = fresh.length ? fresh : IDEAS;
    setIdea(pool[Math.floor(Math.random() * pool.length)]);
  }

  // What the caption says right now: a line at a time while Kelp talks,
  // the whole answer once it's done.
  let caption = HELLO;
  if (latest?.state === "pending") caption = "Hang on, let me think.";
  else if (latest?.state === "failed" && latest.failure) {
    caption = failureText(latest.failure);
  } else if (reply) {
    caption = speaking && line !== null ? (lines[line] ?? "") : reply.answer;
  }
  const finished = latest?.state === "answered" && !speaking;
  const citations = finished ? (reply?.citations ?? []) : [];

  return (
    <div className="kelp-page">
      <KelpScene
        mood={mood}
        beat={latest?.id ?? 0}
        speaking={speaking}
        inset={inset}
        watch={inputRef}
        idea={idea}
        remark={remark}
        feeds={feeds}
        onFed={(count) => setRemark(THANKS[count - 1] ?? ONE_MORE)}
        onPoke={offerIdea}
        onAskIdea={() => {
          if (idea) void submit(idea);
        }}
      />

      <header className="kelp-top">
        <h1 className="kelp-wordmark">Kelp</h1>
        <p className="kelp-who">
          Harshit Uppala builds AI systems and agents on the cloud. Kelp is his
          puffin, and knows a lot about him.
        </p>
        <nav className="kelp-links" aria-label="Other ways in">
          <a href={`${import.meta.env.BASE_URL}portfolio`}>
            Harshit&apos;s portfolio, without the 3D
          </a>
          <a href={profile.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
          <button
            type="button"
            className="kelp-feed"
            onClick={() => setFeeds((n) => n + 1)}
          >
            <svg viewBox="0 0 32 16" aria-hidden="true">
              <path d="M2 8c5-6 15-7 22-1l6-5v12l-6-5C17 15 7 14 2 8z" />
              <circle cx="8" cy="7" r="1.2" />
            </svg>
            Toss Kelp a capelin
          </button>
          <button
            type="button"
            className="kelp-sound"
            aria-pressed={sound}
            onClick={toggleSound}
          >
            {sound ? "Sound on" : "Sound off"}
          </button>
        </nav>
      </header>

      <div ref={bottomRef} className="kelp-bottom">
        <div className="kelp-caption" role="status" aria-live="polite">
          {latest && (
            <p className="kelp-asked">
              <span className="visually-hidden">You asked: </span>
              {latest.question}
            </p>
          )}
          <p className="kelp-caption-who">
            {latest ? "Kelp" : "Kelp, Harshit's puffin. An AI."}
          </p>
          <p className="kelp-caption-text">{caption}</p>
          {(latest?.state === "failed" || (finished && reply?.refused)) && (
            <p className="kelp-caption-extra">
              Harshit&apos;s email:{" "}
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </p>
          )}
          {citations.length > 0 && (
            <button
              type="button"
              className="kelp-sources-toggle"
              aria-expanded={showSources}
              onClick={() => setShowSources((open) => !open)}
            >
              {showSources
                ? "Hide where this came from"
                : "Where Kelp heard this"}
            </button>
          )}
          {citations.length > 0 && showSources && (
            <ul className="kelp-sources">
              {citations.map((c) => (
                <li key={`${c.id}-${c.quote}`}>
                  <p className="kelp-source-topic">{c.topic}</p>
                  <blockquote>
                    <p>{c.quote}</p>
                  </blockquote>
                </li>
              ))}
            </ul>
          )}
        </div>

        {suggestions.length > 0 && !busy && (
          <ul className="kelp-suggestions" aria-label="Questions to try">
            {suggestions.map((q) => (
              <li key={q}>
                <button type="button" onClick={() => void submit(q)}>
                  {q}
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="kelp-bar" onSubmit={onSubmit}>
          <label className="visually-hidden" htmlFor="kelp-input">
            Your question for Kelp
          </label>
          <input
            ref={inputRef}
            id="kelp-input"
            type="text"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={MAX_QUESTION_LENGTH}
            placeholder={hearing ? "Listening…" : "Ask Kelp about Harshit"}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          {mic && (
            <button
              type="button"
              className="kelp-mic"
              aria-pressed={hearing}
              aria-label={hearing ? "Stop listening" : "Ask out loud"}
              title="Your browser turns what you say into text. Chrome and Safari do that on Google's or Apple's servers."
              onClick={toggleMic}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
              </svg>
            </button>
          )}
          <button
            type="submit"
            className="kelp-send"
            aria-disabled={busy || !draft.trim()}
          >
            Ask
          </button>
        </form>
        {micNote && <p className="kelp-mic-note">{micNote}</p>}
      </div>
    </div>
  );
}
