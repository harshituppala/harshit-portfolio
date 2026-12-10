// Keyword retrieval over Harshit's notes, used to answer in the browser when
// the live backend isn't set up or can't be reached. A copy of
// src/retrieve.ts in the Ask Harshit backend, where its fake model uses it.
// Keep the two in step.

export interface Passage {
  id: string;
  topic: string;
  text: string;
}

export interface Match<D extends Passage = Passage> {
  doc: D;
  score: number;
  /** Share of the question's weight that this passage covers, 0 to 1. */
  coverage: number;
  /** The question's words this passage matched, directly or through a synonym. */
  matched: string[];
}

const STOPWORDS = new Set(
  (
    "a about after all also am an and any are as at be because been but by can could did do does doing for from " +
    "had has have having he her him his how i if in into is it its just me more most my no not of on or our out " +
    "so some than that the their them then there these they this to too up us very was we were what when where " +
    "which who whom why will with would you your yours tell harshit ever really much many get got like know " +
    "kind sort thing things"
  ).split(" "),
);

// Words a visitor might use, mapped to the words the notes use.
const SYNONYMS: Record<string, string[]> = {
  job: ["work", "experience"],
  worked: ["work"],
  working: ["work"],
  employer: ["work"],
  career: ["work", "role"],
  hire: ["role"],
  hiring: ["role"],
  position: ["role"],
  looking: ["role"],
  university: ["memorial"],
  college: ["memorial"],
  school: ["memorial", "university"],
  study: ["degree", "computer", "science"],
  studied: ["degree", "computer", "science"],
  major: ["degree", "computer", "science"],
  graduate: ["graduating", "degree"],
  graduation: ["graduating", "degree"],
  mun: ["memorial"],
  stack: ["python", "typescript", "fastapi", "react", "postgresql"],
  tech: ["python", "typescript", "postgresql"],
  technologies: ["python", "typescript", "postgresql"],
  skill: ["python", "typescript", "fastapi", "aws"],
  cert: ["certified", "aws"],
  certification: ["certified", "aws"],
  cloud: ["aws", "terraform"],
  amazon: ["aws"],
  project: ["built", "atla", "chaoslab", "zerosheet"],
  built: ["build"],
  building: ["build"],
  email: ["reach", "contact"],
  contact: ["reach", "email"],
  reach: ["email"],
  hobby: ["outside", "motorcycle", "guitar"],
  free: ["outside"],
  fun: ["outside", "motorcycle"],
  weekend: ["outside"],
  bike: ["motorcycle"],
  ride: ["motorcycle"],
  riding: ["motorcycle"],
  gym: ["working", "out"],
  exercise: ["working", "out"],
  speak: ["language", "fluent"],
  music: ["guitar"],
  instrument: ["guitar"],
  wrong: ["didn't", "first", "lesson"],
  fail: ["didn't", "first", "lesson"],
  failed: ["didn't", "first", "lesson"],
  failure: ["didn't", "first", "lesson"],
  mistake: ["didn't", "first", "lesson"],
  setback: ["didn't", "first", "lesson"],
  challenge: ["didn't", "first", "lesson"],
  learned: ["lesson", "took"],
  ai: ["ai"],
  llm: ["ai"],
  relocate: ["moving", "remote"],
  relocation: ["moving", "remote"],
  move: ["moving"],
  remote: ["remote"],
  oss: ["open", "contributed"],
  contribution: ["contributed"],
  rideshare: ["ride", "share"],
  uber: ["uber"],
};

// Common verbs that say little about what is being asked. They still count,
// but for much less.
const LIGHT = new Set(
  "work worked working use used using find found make made build built think feel felt want go went say said done favourite favorite best talking".split(
    " ",
  ),
);

/** A passage must cover at least this share of the question's weight to count. */
const MIN_COVERAGE = 0.4;
const MIN_SCORE = 1.5;

export function terms(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [])
    .map((word) => word.replace(/'s$/, ""))
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
    .map(stem);
}

function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss"))
    return word.slice(0, -1);
  if (word.length > 5 && word.endsWith("ed")) return word.slice(0, -2);
  return word;
}

export class Retriever<D extends Passage = Passage> {
  readonly #docs: { doc: D; body: Set<string>; topic: Set<string> }[];
  readonly #idf: Map<string, number>;

  constructor(docs: D[]) {
    this.#docs = docs.map((doc) => ({
      doc,
      body: new Set(terms(doc.text)),
      topic: new Set(terms(doc.topic)),
    }));
    const df = new Map<string, number>();
    for (const { body, topic } of this.#docs) {
      for (const term of new Set([...body, ...topic]))
        df.set(term, (df.get(term) ?? 0) + 1);
    }
    const n = this.#docs.length;
    this.#idf = new Map(
      [...df].map(([term, count]) => [term, 1 + Math.log(n / count)]),
    );
  }

  /** Passages that answer the question, best first. Empty when nothing covers it. */
  search(question: string, limit = 2): Match<D>[] {
    // Words that appear in no note at all still count against coverage, so
    // "what motorcycle do you ride" doesn't pass on "motorcycle" alone when
    // the visitor asked about a specific model. Unknown words weigh 1.
    const allAsked = terms(question);
    if (allAsked.length === 0) return [];

    const weight = (term: string) =>
      (this.#idf.get(term) ?? 1) * (LIGHT.has(term) ? 0.3 : 1);
    // A synonym that is itself one of the question's words adds nothing new.
    const synonymsOf = (term: string) =>
      (SYNONYMS[term] ?? []).filter((s) => !allAsked.includes(s));
    const synonymWeight = (term: string) =>
      Math.max(0, ...synonymsOf(term).map((s) => this.#idf.get(s) ?? 0)) *
      (LIGHT.has(term) ? 0.3 : 1);
    const total = allAsked.reduce(
      (sum, term) => sum + Math.max(weight(term), synonymWeight(term) * 0.8),
      0,
    );

    const matches: Match<D>[] = [];
    for (const entry of this.#docs) {
      let score = 0;
      const matched: string[] = [];
      for (const term of allAsked) {
        const direct = entry.body.has(term) || entry.topic.has(term);
        const viaSynonym =
          !direct &&
          synonymsOf(term).some((s) => entry.body.has(s) || entry.topic.has(s));
        if (direct || viaSynonym) {
          matched.push(term);
          let gain = direct ? weight(term) : synonymWeight(term) * 0.8;
          if (entry.topic.has(term) && !LIGHT.has(term)) gain *= 1.5;
          score += gain;
        }
      }
      const coverage = Math.min(1, score / total);
      if (score >= MIN_SCORE && coverage >= MIN_COVERAGE)
        matches.push({ doc: entry.doc, score, coverage, matched });
    }
    // On a tie, prefer the passage that gets to the point first.
    const firstHit = (m: Match<D>) => {
      const words = terms(m.doc.text);
      const at = words.findIndex((w) => m.matched.includes(w));
      return at === -1 ? words.length : at;
    };
    matches.sort((a, b) => b.score - a.score || firstHit(a) - firstHit(b));
    const best = matches[0];
    if (!best) return [];
    // Further passages only if they're nearly as strong as the best one and
    // match something it doesn't.
    const covered = new Set(best.matched);
    const extra = matches
      .slice(1)
      .filter(
        (m) =>
          m.score >= best.score * 0.75 &&
          m.matched.some((t) => !covered.has(t)),
      );
    return [best, ...extra].slice(0, limit);
  }
}

/** Splits a passage into sentences without breaking on "St. John's". */
export function sentences(text: string): string[] {
  return text
    .replace(/\bSt\. /g, "St\u0000")
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.replace(/\u0000/g, ". "))
    .filter(Boolean);
}
