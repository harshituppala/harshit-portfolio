import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { AskReply } from "../ask/types";
import { KELP } from "../ask/voices";
import { profile } from "../data/portfolio";
import { canSpeak, speak, stopSpeaking } from "../kelp/speech";
import { AskHarshit } from "./AskHarshit";

const SOUND_KEY = "kelp-sound";

function soundWanted() {
  if (!canSpeak()) return false;
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

// How much of the screen the chat panel covers, so the scene can keep Kelp
// in the open part: the right side on wide screens, the bottom on phones.
function useInset(panel: RefObject<HTMLElement>) {
  const [inset, setInset] = useState({ right: 0, bottom: 0 });
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const measure = () => {
      const wide = window.innerWidth >= 900;
      const box = el.getBoundingClientRect();
      setInset(
        wide
          ? { right: window.innerWidth - box.left, bottom: 0 }
          : { right: 0, bottom: Math.round(window.innerHeight * 0.42) },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [panel]);
  return inset;
}

export function KelpPage() {
  const panelRef = useRef<HTMLElement>(null);
  const inset = useInset(panelRef);
  const [sound, setSound] = useState(soundWanted);
  const [speaking, setSpeaking] = useState(false);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => () => stopSpeaking(), []);

  const readAloud = useCallback((reply: AskReply) => {
    if (!soundRef.current) return;
    speak(reply.answer, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  }, []);

  function toggleSound() {
    const next = !sound;
    setSound(next);
    if (!next) {
      stopSpeaking();
      setSpeaking(false);
    }
    try {
      window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      // Private browsing: the choice lasts until the page closes.
    }
  }

  return (
    <div className="kelp-page">
      <div ref={setStage} />
      <header className="kelp-top">
        <h1 className="kelp-wordmark">Kelp</h1>
        <p className="kelp-tagline">
          A puffin on the cliffs outside St. John&apos;s who knows Harshit
          Uppala&apos;s notes. Kelp is an AI.
        </p>
        <nav className="kelp-links" aria-label="Other ways in">
          <a href={`${import.meta.env.BASE_URL}portfolio`}>
            Harshit&apos;s portfolio, without the 3D
          </a>
          <a href={profile.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
          {canSpeak() && (
            <button
              type="button"
              className="kelp-sound"
              aria-pressed={sound}
              onClick={toggleSound}
            >
              {sound ? "Sound on" : "Sound off"}
            </button>
          )}
        </nav>
      </header>

      <section ref={panelRef} className="kelp-panel" aria-label="Ask Kelp">
        <p className="kelp-intro">
          Morning. I&apos;m Kelp. Harshit leaves his notes in my burrow, so ask
          me anything about him and I&apos;ll go and look. If there&apos;s no
          note on it, I&apos;ll tell you.
        </p>
        <AskHarshit
          email={profile.email}
          voice={KELP}
          onAnswer={readAloud}
          speaking={speaking}
          inset={inset}
          stage={stage}
        />
      </section>
    </div>
  );
}
