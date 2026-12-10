// Kelp reads its answers aloud with the browser's own speech voices. Nothing
// is sent anywhere, and the voice depends on the visitor's device.

const PREFERRED = [/en-CA/i, /en-IE/i, /en-GB/i, /en-AU/i, /en-US/i, /^en/i];

// Voices that tend to sound natural, where a device has them.
const GOOD_NAMES =
  /natural|neural|premium|enhanced|google uk english female|samantha|karen|moira|tessa|serena|sonia|libby|clara/i;

let chosen: SpeechSynthesisVoice | null = null;

function pickVoice(): SpeechSynthesisVoice | null {
  if (chosen) return chosen;
  const voices = window.speechSynthesis.getVoices();
  for (const lang of PREFERRED) {
    const matches = voices.filter((v) => lang.test(v.lang));
    const pick = matches.find((v) => GOOD_NAMES.test(v.name)) ?? matches[0];
    if (pick) {
      chosen = pick;
      return pick;
    }
  }
  return null;
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

// Email addresses and ids read badly out loud, so they're left to the screen.
function forReading(text: string) {
  return text
    .replace(/\S+@\S+\.\w+/g, "the address on screen")
    .replace(/\s+/g, " ")
    .trim();
}

export function speak(
  text: string,
  events: { onStart: () => void; onEnd: () => void },
) {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const line = new SpeechSynthesisUtterance(forReading(text));
  const voice = pickVoice();
  if (voice) {
    line.voice = voice;
    line.lang = voice.lang;
  }
  // A little higher and quicker than the default: a small seabird, not a
  // newsreader.
  line.pitch = 1.3;
  line.rate = 1.05;
  line.onstart = events.onStart;
  line.onend = events.onEnd;
  line.onerror = events.onEnd;
  synth.speak(line);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

// Some browsers load their voices after the page, so ask early.
if (canSpeak()) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    chosen = null;
  });
}
