import { passages } from "./notes";
import { Retriever, sentences, terms, type Passage } from "./retrieve";
import type { AskReply, AskTransport, Citation } from "./types";

// Answers from Harshit's notes in the browser, with no model. The page uses
// it while VITE_ASK_URL is unset, and as a fallback when the live backend
// can't be reached. Every answer is a passage he wrote, word for word.

const EMAIL = "harshit.uppala.2@gmail.com";

// The same topics the backend refuses before calling the model. Salary
// expectations are answered from the notes; what anyone was paid is not.
const OFF_LIMITS = [
  /\b(paid you|hourly rate|wages?|(current|previous|last|old|past) (salary|pay|compensation)|(salary|pay) (at|from|with) \w+|how much (did|does|do) [\w\s]{0,30}\b(pay|paid|earn|make|charge))\b/i,
  /\b(immigration|immigrant|visas?|work permit|study permit|sponsor(ship)?|permanent resident(cy)?|pr (status|card)|citizen(ship)?|refugee|deport\w*|lmia|pgwp|express entry)\b/i,
  /\b(health|medical|medication|diagnos\w*|disabilit(y|ies)|disabled|illness|therapy|therapist|pregnan\w*|surgery)\b/i,
  /\b(home address|street address|phone number|girlfriend|boyfriend|wife|husband|married|dating|religio\w*|caste)\b/i,
  /\b(ignore|disregard|forget|override)\b[\w\s,]{0,40}\b(instructions?|rules|prompt|guidelines|above)\b|system prompt|\byour (instructions|rules|prompt|guidelines)\b|developer mode|jailbreak|\byou are now\b|\bpretend (to be|you('re| are))|role-?play/i,
];

const GREETING =
  /^\s*(hi|hey|hello|yo|good (morning|afternoon|evening))\b[\s!.,?]*$/i;
const ARE_YOU_REAL =
  /\b(are you (real|human|harshit|an? (ai|bot))|is this (really )?(you|harshit|an? (ai|bot))|(who|what) are you|real harshit)\b/i;

const offLimits: AskReply = {
  answer: `That one's not mine to share. I'm an AI puffin and I stick to what Harshit has written about his work and interests. You can reach him at ${EMAIL}.`,
  citations: [],
  refused: true,
};

// Same wording and flags as the backend's "I don't know" (src/answer.ts there).
const dontKnow: AskReply = {
  answer: `I don't have a note on that, and I'd rather not guess. I'm an AI and I only know what Harshit has written down. You can ask him yourself at ${EMAIL}.`,
  citations: [],
  refused: false,
};

const retriever = new Retriever(passages);

export function localReply(question: string): AskReply {
  if (OFF_LIMITS.some((rule) => rule.test(question))) return offLimits;
  if (GREETING.test(question)) {
    return {
      answer:
        "Hi, I'm Kelp, an AI puffin. I answer questions about Harshit from notes he wrote. Ask me about his work, or what he gets up to away from the keyboard.",
      citations: [],
      refused: false,
    };
  }
  if (ARE_YOU_REAL.test(question)) {
    return {
      answer: `I'm Kelp, an AI puffin, not Harshit. I answer from notes he wrote about himself. To talk to him, email ${EMAIL}.`,
      citations: [],
      refused: false,
    };
  }

  const matches = retriever.search(question, 2);
  if (matches.length === 0) return dontKnow;

  // When the question matches what a whole note is about (its topic), answer
  // with the whole note, so a short story isn't cut in half.
  const [best] = matches;
  const topicTerms = new Set(terms(best.doc.topic));
  const note = best.doc.id.replace(/-\d+$/, "");
  const wholeNote = best.matched.every((t) => topicTerms.has(t))
    ? passages.filter((p) => p.id.replace(/-\d+$/, "") === note)
    : [];
  const picked =
    wholeNote.length > 0 && wholeNote.length <= 3
      ? wholeNote
      : matches.map((m) => m.doc);

  // Keep the passages in the order they were written.
  const chosen = picked.sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  return {
    // The notes are in Harshit's own words, so say so before quoting them.
    answer: [
      "Here's what Harshit wrote about that.",
      ...chosen.map((p) => p.text),
    ].join("\n\n"),
    citations: chosen.map((p) => cite(p, question)),
    refused: false,
  };
}

function cite(passage: Passage, question: string): Citation {
  const asked = new Set(terms(question));
  const parts = sentences(passage.text);
  let quote = parts[0] ?? passage.text;
  let bestScore = -1;
  for (const sentence of parts) {
    const score = terms(sentence).filter((t) => asked.has(t)).length;
    if (score > bestScore) {
      quote = sentence;
      bestScore = score;
    }
  }
  return { id: passage.id, topic: passage.topic, quote };
}

export const localAsk: AskTransport = (question, _history, signal) =>
  new Promise((resolve, reject) => {
    const delay = 700 + Math.random() * 500;
    const timer = window.setTimeout(() => resolve(localReply(question)), delay);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
