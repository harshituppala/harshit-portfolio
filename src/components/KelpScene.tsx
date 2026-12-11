import { useEffect, useRef, useState, type RefObject } from "react";
import type { KelpMood } from "../kelp/mood";
import type { Stage } from "../kelp/stage";
import { KelpDrawing } from "./KelpDrawing";

function canDrawWebGL() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl"));
  } catch {
    return false;
  }
}

// Kelp on its clifftop. The 3D scene loads after the rest of the page, and
// the ink drawing stands in until it's ready or if it can't load.
export function KelpScene({
  mood,
  beat,
  speaking,
  inset,
  watch,
  idea,
  remark,
  feeds,
  onFed,
  onPoke,
  onAskIdea,
}: {
  mood: KelpMood;
  beat: number;
  speaking: boolean;
  inset: { right: number; bottom: number };
  // While someone types, Kelp looks at this.
  watch: RefObject<HTMLElement>;
  idea: string | null;
  // Something Kelp says out of the blue, like thanks for a fish.
  remark: string | null;
  // Goes up by one each time someone tosses Kelp a fish.
  feeds: number;
  onFed: (count: number) => void;
  onPoke: () => void;
  onAskIdea: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const pokeRef = useRef(onPoke);
  pokeRef.current = onPoke;
  const fedRef = useRef(onFed);
  fedRef.current = onFed;
  const [ready, setReady] = useState(false);
  const [mouse, setMouse] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canDrawWebGL()) return;
    let cancelled = false;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setMouse(window.matchMedia("(pointer: fine)").matches);
    import("../kelp/stage")
      .then(({ createStage }) => {
        if (cancelled) return;
        stageRef.current = createStage(canvas, {
          reducedMotion,
          onPoke: () => pokeRef.current(),
          onFed: (count) => fedRef.current(count),
        });
        setReady(true);
      })
      .catch(() => {
        // The drawing stays up.
      });
    return () => {
      cancelled = true;
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => {
    stageRef.current?.setMood(mood, beat);
    if (mood === "listening" && watch.current) {
      const box = watch.current.getBoundingClientRect();
      stageRef.current?.lookAt(box.left + box.width * 0.3, box.top);
    }
  }, [mood, beat, ready, watch]);

  useEffect(() => {
    if (feeds > 0) stageRef.current?.feed();
  }, [feeds]);

  useEffect(() => {
    stageRef.current?.setSpeaking(speaking);
  }, [speaking, ready]);

  useEffect(() => {
    stageRef.current?.setInset(inset);
  }, [inset, ready]);

  // Kelp watches the cursor anywhere on the page.
  useEffect(() => {
    if (!ready) return;
    const follow = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        stageRef.current?.lookAt(event.clientX, event.clientY);
      }
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [ready]);

  return (
    <div className={ready ? "kelp-scene is-ready" : "kelp-scene"}>
      <canvas
        ref={canvasRef}
        tabIndex={ready ? 0 : -1}
        role="button"
        aria-label="Kelp the puffin. Press for a question idea."
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            stageRef.current?.poke();
          }
        }}
      />
      <KelpDrawing mood={mood} beat={beat} />
      {remark && (
        <p className="kelp-remark" role="status">
          {remark}
        </p>
      )}
      {idea && !remark && (
        <button type="button" className="kelp-idea" onClick={onAskIdea}>
          <strong>Kelp:</strong> You could ask me &ldquo;{idea}&rdquo;
        </button>
      )}
      {ready && mouse && (
        <p className="kelp-hint" aria-hidden="true">
          Drag to look around. Click the grass and Kelp walks over, or the water
          and it goes for a swim. Click Kelp for a question idea.
        </p>
      )}
    </div>
  );
}
