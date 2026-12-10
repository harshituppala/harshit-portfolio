export type Role = "user" | "assistant";

export type Turn = { role: Role; text: string };

// Who answers: the AI version of Harshit on the main page, or Kelp the puffin
// on the clifftop page. The backend gives each its own voice.
export type Persona = "harshit" | "kelp";

export type Citation = { id: string; topic: string; quote: string };

export type AskReply = {
  answer: string;
  citations: Citation[];
  refused: boolean;
  // Kelp's answer read aloud, as base64 MP3, when the page asked for it.
  audio?: string;
};

// Why a question got no answer. Each one gets its own message in the UI.
export type AskFailure = "invalid" | "throttled" | "unavailable" | "network";

export class AskError extends Error {
  readonly kind: AskFailure;

  constructor(kind: AskFailure) {
    super(kind);
    this.kind = kind;
  }
}

// Anything that can turn a question into a reply. The text form is the only
// one today. A voice form can sit next to it later: it records, transcribes
// to a question, calls the same transport and reads the answer aloud.
export type AskTransport = (
  question: string,
  history: Turn[],
  signal: AbortSignal,
) => Promise<AskReply>;
