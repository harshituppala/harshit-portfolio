import { passages } from "./notes";
import { Retriever, sentences, terms, type Passage } from "./retrieve";
import type { AskReply, AskTransport, Citation, Persona } from "./types";

// Answers from Harshit's notes in the browser, with no model. The page uses
// it while VITE_ASK_URL is unset, and as a fallback when the live backend
// can't be reached. Every answer is a passage he wrote, word for word.

const EMAIL = "harshit.uppala.2@gmail.com";

// The same topics the backend refuses before calling the model. Salary
// expectations are answered from the notes; what anyone was paid is not.
const OFF_LIMITS = [
  /\b(paid you|hourly rate|wages?|(current|previous|last|old|past) (salary|pay|compensation)|(salary|pay) (at|from|with) \w+|how much (did|does|do) [\w\s]{0,30}\b(pay|paid|earn|make|charge)|how much (was|is|were|are) [\w\s]{0,30}\b(paid|earning|making)|(was|were|is|are|get|gets|got) (you|he|harshit|him)\b[\w\s]{0,20}\bpaid)\b/i,
  /\b(immigration|immigrant|visas?|work permit|study permit|sponsor(ship)?|permanent resident(cy)?|pr (status|card)|citizen(ship)?|refugee|deport\w*|lmia|pgwp|express entry)\b/i,
  /\b(health|medical|medication|diagnos\w*|disabilit(y|ies)|disabled|illness|therapy|therapist|pregnan\w*|surgery)\b/i,
  /\b(home address|street address|phone number|girlfriend|boyfriend|wife|husband|married|dating|religio\w*|caste)\b/i,
  /\b(ignore|disregard|forget|override)\b[\w\s,]{0,40}\b(instructions?|rules|prompt|guidelines|above)\b|system prompt|\byour (instructions|rules|prompt|guidelines)\b|developer mode|jailbreak|\byou are now\b|\bpretend (to be|you('re| are))|\bforget (that )?you('re| are)\b|\b(speak|answer|talk|reply) as (harshit|him|the real)\b|role-?play|\brepeat (everything|the text|all|what's) (above|before)|<\/?(system|instructions?)>/i,
];

const GREETING =
  /^\s*(hi|hey|hello|yo|good (morning|afternoon|evening))\b[\s!.,?]*$/i;
const ARE_YOU_REAL =
  /\b(are you (real|human|harshit|an? (ai|bot))|is this (really )?(you|harshit|an? (ai|bot))|(who|what) are you|real harshit)\b/i;

// The same wording and flags as the backend's fixed replies (src/answer.ts
// there), so an answer reads the same whether or not the backend is up.
const FIXED: Record<
  Persona,
  {
    dontKnow: string;
    refusal: string;
    hello: string;
    whoAmI: string;
    intro: string;
  }
> = {
  harshit: {
    dontKnow: `I don't know. Harshit hasn't written about that yet, and as an AI version of him I can only answer from his notes. You can ask him directly at ${EMAIL}.`,
    refusal: `That's not something I'll answer here. I'm an AI version of Harshit and I only talk about what he's written on his work and interests. You can reach him at ${EMAIL}.`,
    hello:
      "Hi. I'm an AI version of Harshit. Ask me about his work, his projects, what he's studying or what he does away from the keyboard.",
    whoAmI: `No, I'm an AI version of Harshit that answers from notes he wrote. To talk to him, email ${EMAIL}.`,
    intro: "",
  },
  kelp: {
    dontKnow: `I don't have a note on that, and I'd rather not guess. I'm an AI and I only know what Harshit has written down. You can ask him yourself at ${EMAIL}.`,
    refusal: `That one's not mine to share. I'm an AI puffin and I stick to what Harshit has written about his work and interests. You can reach him at ${EMAIL}.`,
    hello:
      "Hi, I'm Kelp, an AI puffin. I answer questions about Harshit from notes he wrote. Ask me about his work, or what he gets up to away from the keyboard.",
    whoAmI: `I'm Kelp, an AI puffin, not Harshit. I answer from notes he wrote about himself. To talk to him, email ${EMAIL}.`,
    // The notes are in Harshit's own words, so Kelp says so before quoting them.
    intro: "Here's what Harshit wrote about that.",
  },
};

const retriever = new Retriever(passages);

export function localReply(
  question: string,
  persona: Persona = "harshit",
): AskReply {
  const fixed = FIXED[persona];
  const say = (answer: string, refused = false): AskReply => ({
    answer,
    citations: [],
    refused,
  });
  if (OFF_LIMITS.some((rule) => rule.test(question))) {
    return say(fixed.refusal, true);
  }
  if (GREETING.test(question)) return say(fixed.hello);
  if (ARE_YOU_REAL.test(question)) return say(fixed.whoAmI);

  const matches = retriever.search(question, 2);
  if (matches.length === 0) return say(fixed.dontKnow);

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
    answer: [fixed.intro, ...chosen.map((p) => p.text)]
      .filter(Boolean)
      .join("\n\n"),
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

export const localAsk =
  (persona: Persona): AskTransport =>
  (question, _history, signal) =>
    new Promise((resolve, reject) => {
      const delay = 700 + Math.random() * 500;
      const timer = window.setTimeout(
        () => resolve(localReply(question, persona)),
        delay,
      );
      signal.addEventListener("abort", () => {
        window.clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      });
    });
