// Speech-to-text for the mic button, using the browser's own recogniser.
// Chrome sends the audio to Google to transcribe and Safari to Apple, so the
// page says so next to the button. Browsers without it don't show the mic.

type Result = { isFinal: boolean; 0: { transcript: string } };

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<Result> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type RecognitionClass = new () => Recognition;

function recogniser(): RecognitionClass | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionClass;
    webkitSpeechRecognition?: RecognitionClass;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canListen() {
  return recogniser() !== null;
}

export type Listening = { stop(): void };

// Listens for one question. `onHeard` gets the words so far while the person
// is still talking, and `onDone` the final question, or an empty string if
// nothing was caught.
export function listen(events: {
  onHeard: (text: string) => void;
  onDone: (text: string) => void;
  onError: (reason: "blocked" | "failed") => void;
}): Listening | null {
  const Recognition = recogniser();
  if (!Recognition) return null;
  const r = new Recognition();
  r.lang = "en-CA";
  r.interimResults = true;
  r.continuous = false;
  let heard = "";
  let failed = false;
  r.onresult = (event) => {
    heard = Array.from(event.results, (result) => result[0].transcript)
      .join(" ")
      .trim();
    events.onHeard(heard);
  };
  r.onerror = (event) => {
    if (event.error === "no-speech" || event.error === "aborted") return;
    failed = true;
    events.onError(
      event.error === "not-allowed" || event.error === "service-not-allowed"
        ? "blocked"
        : "failed",
    );
  };
  r.onend = () => {
    if (!failed) events.onDone(heard);
  };
  r.start();
  return { stop: () => r.stop() };
}
