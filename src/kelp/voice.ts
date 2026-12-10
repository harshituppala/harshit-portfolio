// Plays Kelp's spoken answer and keeps the captions in step with it.

// The voice comes back from Polly a touch faster and higher here, which
// makes it sound more like a small animated bird and less like an
// announcer.
const PLAYBACK_RATE = 1.12;
const MAX_WORDS = 14;

// Splits an answer into caption lines: one sentence each, with long
// sentences broken at a comma near the middle.
export function captionLines(text: string): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'“])/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lines: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.split(" ");
    if (words.length <= MAX_WORDS) {
      lines.push(sentence);
      continue;
    }
    const middle = sentence.length / 2;
    let cut = -1;
    for (
      let i = sentence.indexOf(",");
      i !== -1;
      i = sentence.indexOf(",", i + 1)
    ) {
      if (cut === -1 || Math.abs(i - middle) < Math.abs(cut - middle)) cut = i;
    }
    if (cut === -1) {
      const half = Math.ceil(words.length / 2);
      lines.push(words.slice(0, half).join(" "), words.slice(half).join(" "));
    } else {
      lines.push(sentence.slice(0, cut + 1), sentence.slice(cut + 1).trim());
    }
  }
  return lines;
}

export type Playback = { stop(): void };

// Plays the audio, and says which caption line is being spoken by sharing
// the clip's length out between the lines by how long each one is.
export function play(
  audio: string,
  lines: string[],
  events: {
    onLine: (index: number) => void;
    onStart: () => void;
    onEnd: (finished: boolean) => void;
  },
): Playback {
  const clip = new Audio(`data:audio/mpeg;base64,${audio}`);
  clip.preservesPitch = false;
  clip.playbackRate = PLAYBACK_RATE;
  const total = lines.reduce((sum, line) => sum + line.length, 0) || 1;
  const ends: number[] = [];
  let running = 0;
  for (const line of lines) {
    running += line.length;
    ends.push(running / total);
  }

  let frame = 0;
  let shown = -1;
  let done = false;
  const finish = (finished: boolean) => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    events.onEnd(finished);
  };
  const follow = () => {
    if (clip.duration > 0) {
      const progress = clip.currentTime / clip.duration;
      const index = Math.max(
        0,
        ends.findIndex((end) => progress <= end),
      );
      if (index !== shown) {
        shown = index;
        events.onLine(index);
      }
    }
    frame = requestAnimationFrame(follow);
  };
  clip.addEventListener("playing", () => {
    events.onStart();
    follow();
  });
  clip.addEventListener("ended", () => finish(true));
  clip.addEventListener("error", () => finish(false));
  // Some browsers block audio that doesn't follow a click closely enough.
  clip.play().catch(() => finish(false));

  return {
    stop() {
      clip.pause();
      finish(false);
    },
  };
}
