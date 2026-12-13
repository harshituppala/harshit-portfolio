import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { capeSpearNow } from "../lib/sun";

/*
  The Cape Spear light, seen side on from the sea.

  The real light shows three white flashes every fifteen seconds. Here that
  is three beams set 72 degrees apart on a lens turning once every fifteen
  seconds, so the lamp flashes three times, three seconds apart, whenever the
  beams swing past the viewer. While Kelp is looking for an answer the
  lens turns faster, and once an answer lands one beam swings round and holds
  on it for a few seconds before the light goes back to its usual turn.
*/

export type BeamPhase = "idle" | "thinking" | "answered" | "error";

export type BeamSignal = {
  phase: BeamPhase;
  // Changes on every new answer or failure, so the beam reacts each time.
  key: number;
  target: HTMLElement | null;
};

const TURN = Math.PI * 2;
const PERIOD_S = 15;
const IDLE_SPEED = TURN / PERIOD_S;
const BEAM_OFFSETS = [0, TURN / 5, (2 * TURN) / 5];
const HOLD_MS = 8000;
// Canvas pixels per CSS pixel. The beam and fog are soft, so a lower
// resolution looks the same and costs far less to draw.
const SCALE = 0.5;

type Sim = {
  angle: number;
  speed: number;
  speedTarget: number;
  holdAngle: number | null;
  holdUntil: number;
  tilt: number;
  tiltTarget: number;
  power: number;
  powerTarget: number;
  dimUntil: number;
  lit: number;
  drift: number;
};

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tileable value noise, layered into soft fog banks.
function makeFogTextures() {
  const w = 256;
  const h = 128;
  const rand = mulberry32(1836);
  const octaves = [
    { cells: 3, weight: 0.6 },
    { cells: 6, weight: 0.3 },
    { cells: 12, weight: 0.1 },
  ].map((o) => {
    const gx = o.cells * 2;
    const gy = o.cells;
    const grid = Array.from({ length: gx * gy }, rand);
    return { ...o, gx, gy, grid };
  });
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const values = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (const o of octaves) {
        const fx = (x / w) * o.gx;
        const fy = (y / h) * o.gy;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = smooth(fx - x0);
        const ty = smooth(fy - y0);
        const at = (i: number, j: number) =>
          o.grid[(j % o.gy) * o.gx + (i % o.gx)];
        const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
        const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
        v += (top * (1 - ty) + bottom * ty) * o.weight;
      }
      values[y * w + x] = v;
    }
  }

  const paint = (rgb: [number, number, number], gain: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    const image = ctx.createImageData(w, h);
    for (let i = 0; i < values.length; i++) {
      const banks = Math.max(0, values[i] - 0.38) / 0.62;
      image.data[i * 4] = rgb[0];
      image.data[i * 4 + 1] = rgb[1];
      image.data[i * 4 + 2] = rgb[2];
      image.data[i * 4 + 3] = Math.round(255 * Math.min(1, banks * gain));
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  };

  return {
    shade: paint([75, 91, 102], 0.42),
    light: paint([255, 251, 238], 1.4),
  };
}

function makeCanvas() {
  return document.createElement("canvas");
}

type Point = { x: number; y: number };

export function BeamCanvas({
  hero,
  lamp,
  signal,
}: {
  hero: RefObject<HTMLElement>;
  lamp: RefObject<SVGCircleElement>;
  signal: BeamSignal;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sim = useRef<Sim>({
    angle: TURN * 0.28,
    speed: IDLE_SPEED,
    speedTarget: IDLE_SPEED,
    holdAngle: null,
    holdUntil: 0,
    tilt: 0,
    tiltTarget: 0,
    power: 1,
    powerTarget: 1,
    dimUntil: 0,
    lit: 0,
    drift: 0,
  });
  const lampAt = useRef<Point>({ x: 0, y: 0 });
  const redraw = useRef<() => void>(() => {});
  const reduced = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const heroEl = hero.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !heroEl || !ctx) return;

    const fog = makeFogTextures();
    const beams = makeCanvas();
    const scratch = makeCanvas();
    const beamCtx = beams.getContext("2d");
    const scratchCtx = scratch.getContext("2d");
    if (!beamCtx || !scratchCtx) return;
    const hasCone = typeof scratchCtx.createConicGradient === "function";

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = motionQuery.matches;

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let onScreen = true;

    const measure = () => {
      const box = heroEl.getBoundingClientRect();
      width = box.width;
      height = box.height;
      for (const c of [canvas, beams, scratch]) {
        c.width = Math.max(1, Math.round(width * SCALE));
        c.height = Math.max(1, Math.round(height * SCALE));
      }
      const lampEl = lamp.current;
      if (lampEl) {
        const l = lampEl.getBoundingClientRect();
        lampAt.current = {
          x: l.left + l.width / 2 - box.left,
          y: l.top + l.height / 2 - box.top,
        };
      }
    };

    const drawFog = (
      target: CanvasRenderingContext2D,
      tex: HTMLCanvasElement,
    ) => {
      const s = sim.current;
      const w = target.canvas.width;
      const h = target.canvas.height;
      // Two long, low banks moving in from the Atlantic at different speeds.
      // Tiles keep their proportions whatever the shape of the screen.
      const span = Math.max(w, h * 1.3);
      const layers = [
        { scale: 1.7, speed: 1, alpha: 1, lift: 0 },
        { scale: 0.9, speed: 1.8, alpha: 0.5, lift: 0.37 },
      ];
      for (const layer of layers) {
        const tw = span * layer.scale;
        const th = tw * 0.24;
        const offset = (s.drift * layer.speed * SCALE) % tw;
        target.globalAlpha = layer.alpha;
        // Whole-pixel tiles that overlap by one pixel, sampled half a texel in
        // from the edge. Fractional tile edges blend with transparent space
        // and leave a faint vertical seam in the fog.
        const sw = tex.width - 1;
        const sh = tex.height - 1;
        for (let y = -th * layer.lift; y < h; y += th) {
          for (let x = -offset; x < w; x += tw) {
            target.drawImage(
              tex,
              0.5,
              0.5,
              sw,
              sh,
              Math.floor(x),
              Math.floor(y),
              Math.ceil(tw) + 1,
              Math.ceil(th) + 1,
            );
          }
        }
      }
      target.globalAlpha = 1;
    };

    const drawBeam = (
      origin: Point,
      direction: number,
      length: number,
      spread: number,
      alpha: number,
    ) => {
      if (alpha <= 0.002 || length <= 1) return;
      const w = scratch.width;
      const h = scratch.height;
      scratchCtx.globalCompositeOperation = "source-over";
      scratchCtx.clearRect(0, 0, w, h);
      const colour = (a: number) => `rgba(255, 249, 230, ${a * alpha})`;
      if (hasCone) {
        const cone = scratchCtx.createConicGradient(
          direction - 3 * spread,
          origin.x,
          origin.y,
        );
        const step = spread / TURN;
        const profile = [0, 0.14, 0.6, 1, 0.6, 0.14, 0];
        profile.forEach((a, i) => cone.addColorStop(i * step, colour(a)));
        cone.addColorStop(1, colour(0));
        scratchCtx.fillStyle = cone;
        scratchCtx.fillRect(0, 0, w, h);
      } else {
        scratchCtx.fillStyle = colour(0.7);
        scratchCtx.beginPath();
        scratchCtx.moveTo(origin.x, origin.y);
        scratchCtx.arc(
          origin.x,
          origin.y,
          length,
          direction - spread * 1.4,
          direction + spread * 1.4,
        );
        scratchCtx.closePath();
        scratchCtx.fill();
      }
      const reach = scratchCtx.createRadialGradient(
        origin.x,
        origin.y,
        0,
        origin.x,
        origin.y,
        length,
      );
      reach.addColorStop(0, "rgba(0, 0, 0, 1)");
      reach.addColorStop(0.4, "rgba(0, 0, 0, 0.92)");
      reach.addColorStop(0.8, "rgba(0, 0, 0, 0.5)");
      reach.addColorStop(1, "rgba(0, 0, 0, 0)");
      scratchCtx.globalCompositeOperation = "destination-in";
      scratchCtx.fillStyle = reach;
      scratchCtx.fillRect(0, 0, w, h);
      scratchCtx.globalCompositeOperation = "source-over";
      beamCtx.drawImage(scratch, 0, 0);
    };

    const draw = () => {
      const s = sim.current;
      const w = canvas.width;
      const h = canvas.height;
      const o = { x: lampAt.current.x * SCALE, y: lampAt.current.y * SCALE };
      const power = s.power * s.lit;

      ctx.clearRect(0, 0, w, h);
      drawFog(ctx, fog.shade);

      beamCtx.clearRect(0, 0, w, h);
      let flash = 0;
      for (const offset of BEAM_OFFSETS) {
        const phi = s.angle + offset;
        const across = Math.cos(phi);
        const toward = Math.sin(phi);
        const left = across < 0;
        const lean = s.tilt * Math.abs(across);
        const direction = left ? Math.PI + lean : -lean;
        const room = left ? o.x : w - o.x;
        const length =
          Math.hypot(room, h * 0.5) * (0.12 + 0.88 * Math.abs(across));
        const spread = 0.075 + 0.16 * Math.max(0, toward) ** 2;
        const facing = toward > 0 ? 1 + 0.4 * toward : 1 + 0.5 * toward;
        const alpha = power * (0.55 + 0.45 * Math.abs(across)) * facing;
        drawBeam(o, direction, length, spread, alpha);
        flash += Math.max(0, toward) ** 48;
      }

      ctx.drawImage(beams, 0, 0);
      ctx.drawImage(beams, 0, 0);
      // Fog only shows its texture where the light catches it.
      scratchCtx.clearRect(0, 0, w, h);
      drawFog(scratchCtx, fog.light);
      scratchCtx.globalCompositeOperation = "destination-in";
      scratchCtx.drawImage(beams, 0, 0);
      scratchCtx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.9;
      ctx.drawImage(scratch, 0, 0);
      ctx.globalAlpha = 1;

      // The lamp itself, and the flash when a beam faces the viewer.
      const glow = (radius: number, core: string, a: number) => {
        if (a <= 0.002) return;
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, radius);
        g.addColorStop(0, `rgba(${core}, ${a})`);
        g.addColorStop(0.25, `rgba(${core}, ${a * 0.45})`);
        g.addColorStop(1, `rgba(${core}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(o.x - radius, o.y - radius, radius * 2, radius * 2);
      };
      glow(34 * SCALE * 2, "242, 196, 92", 0.55 * power);
      glow(
        70 * SCALE * 2 + 180 * SCALE * flash,
        "255, 249, 232",
        flash * power,
      );
    };

    const step = (now: number) => {
      const s = sim.current;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;

      s.lit = Math.min(1, s.lit + dt / 1.4);
      s.drift += dt * 16;

      if (s.holdAngle !== null) {
        if (now > s.holdUntil) {
          s.holdAngle = null;
          s.tiltTarget = 0;
        } else {
          const k = 5;
          const accel =
            k * (s.holdAngle - s.angle) - 2 * Math.sqrt(k) * s.speed;
          s.speed += accel * dt;
        }
      }
      if (s.holdAngle === null) {
        s.speed += (s.speedTarget - s.speed) * Math.min(1, dt * 1.6);
      }
      s.angle += s.speed * dt;
      if (s.holdAngle === null && s.angle > TURN * 64) s.angle -= TURN * 64;

      if (s.dimUntil && now > s.dimUntil) {
        s.dimUntil = 0;
        s.powerTarget = 1;
      }
      s.power += (s.powerTarget - s.power) * Math.min(1, dt * 3);
      s.tilt += (s.tiltTarget - s.tilt) * Math.min(1, dt * 2.2);

      draw();
      frame = window.requestAnimationFrame(step);
    };

    const start = () => {
      if (frame || reduced.current || !onScreen || document.hidden) return;
      last = 0;
      frame = window.requestAnimationFrame(step);
    };
    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    // A still picture for reduced motion: one beam laid across the page.
    const still = () => {
      const s = sim.current;
      s.lit = 1;
      s.angle = Math.PI - 0.35;
      s.power = s.powerTarget;
      s.tilt = s.tiltTarget;
      draw();
    };

    redraw.current = () => {
      if (reduced.current) still();
    };

    measure();
    if (reduced.current) still();
    else start();

    const resize = new ResizeObserver(() => {
      measure();
      if (reduced.current || !frame) still();
    });
    resize.observe(heroEl);

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    visibility.observe(heroEl);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    const onMotion = (event: MediaQueryListEvent) => {
      reduced.current = event.matches;
      if (event.matches) {
        stop();
        still();
      } else {
        start();
      }
    };
    motionQuery.addEventListener("change", onMotion);

    return () => {
      stop();
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotion);
    };
  }, [hero, lamp]);

  // React to Kelp's answers.
  useEffect(() => {
    const s = sim.current;
    const now = performance.now();
    if (signal.phase === "thinking") {
      s.holdAngle = null;
      s.speedTarget = IDLE_SPEED * 2.6;
      s.tiltTarget = 0;
    } else if (signal.phase === "answered") {
      s.speedTarget = IDLE_SPEED;
      const heroEl = hero.current;
      const target = signal.target;
      if (heroEl && target) {
        const box = heroEl.getBoundingClientRect();
        const t = target.getBoundingClientRect();
        const tx = t.left + Math.min(t.width, 480) / 2 - box.left;
        const ty = t.top + Math.min(t.height, 240) / 2 - box.top;
        const dx = Math.max(40, lampAt.current.x - tx);
        const dy = lampAt.current.y - ty;
        s.tiltTarget = Math.max(-0.5, Math.min(0.5, Math.atan2(dy, dx)));
      }
      // Next time beam one points straight at the page, with enough room
      // for the lens to slow down on the way.
      const travel = Math.max(0.8, s.speed * 0.9);
      const base = s.angle + travel;
      const wanted = Math.PI;
      const ahead = (((wanted - base) % TURN) + TURN) % TURN;
      s.holdAngle = base + ahead;
      s.holdUntil = now + HOLD_MS;
      if (reduced.current) {
        s.angle = Math.PI;
      }
    } else if (signal.phase === "error") {
      s.holdAngle = null;
      s.speedTarget = IDLE_SPEED;
      s.tiltTarget = 0;
      s.powerTarget = 0.35;
      s.dimUntil = now + 3500;
    } else {
      s.speedTarget = IDLE_SPEED;
    }
    redraw.current();
  }, [signal, hero]);

  return <canvas ref={canvasRef} className="beam" aria-hidden="true" />;
}

/* The headland, drawn like the coastal views printed on old charts. */

// Skyline of the land, left to right, in viewBox units. Sea level is y = 212.
const PROFILE: Point[] = [
  { x: 0, y: 212 },
  { x: 80, y: 209 },
  { x: 150, y: 203 },
  { x: 205, y: 192 },
  { x: 250, y: 178 },
  { x: 288, y: 160 },
  { x: 318, y: 140 },
  { x: 344, y: 121 },
  { x: 366, y: 104 },
  { x: 382, y: 94 },
  { x: 394, y: 84 },
  { x: 406, y: 78 },
  { x: 418, y: 72 },
  { x: 432, y: 66 },
  { x: 446, y: 65 },
  { x: 458, y: 68 },
  { x: 470, y: 66 },
  { x: 486, y: 70 },
  { x: 500, y: 73 },
  { x: 512, y: 74 },
  { x: 524, y: 76 },
  { x: 534, y: 80 },
  { x: 541, y: 92 },
  { x: 546, y: 104 },
  { x: 549, y: 121 },
  { x: 554, y: 130 },
  { x: 557, y: 148 },
  { x: 562, y: 160 },
  { x: 566, y: 178 },
  { x: 572, y: 190 },
  { x: 578, y: 199 },
  { x: 586, y: 206 },
  { x: 596, y: 210 },
  { x: 600, y: 212 },
];

function profileAt(x: number) {
  for (let i = 1; i < PROFILE.length; i++) {
    const a = PROFILE[i - 1];
    const b = PROFILE[i];
    if (x <= b.x) {
      const t = (x - a.x) / (b.x - a.x);
      return { y: a.y + (b.y - a.y) * t, slope: (b.y - a.y) / (b.x - a.x) };
    }
  }
  return { y: 212, slope: 0 };
}

function smoothPath(points: Point[]) {
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    // A loose tension keeps the rock looking like rock.
    const c1 = { x: p1.x + (p2.x - p0.x) / 7, y: p1.y + (p2.y - p0.y) / 7 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 7, y: p2.y - (p3.y - p1.y) / 7 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x} ${p2.y}`;
  }
  return d;
}

// Engraver's strokes: they hang from the skyline and lean downhill, longer
// and closer together where the ground is steep.
function hachures() {
  const rand = mulberry32(52);
  let d = "";
  let x = 150;
  while (x < 590) {
    const { y, slope } = profileAt(x);
    const steep = Math.min(1, Math.abs(slope));
    const gap = 2.2 + (1 - steep) * 4.5 + rand() * 2.6;
    x += gap;
    if (steep < 0.12 && rand() > 0.3) continue;
    const length = (2.5 + 30 * steep) * (0.45 + rand() * 0.55);
    const lean = (slope < 0 ? -1 : 1) * Math.min(0.45, steep * 0.5);
    const top = y + 1.8 + rand() * 1.4;
    const bottom = Math.min(211, top + length);
    if (bottom - top < 1.5) continue;
    const drift = (bottom - top) * lean;
    d += `M${x.toFixed(1)} ${top.toFixed(1)}l${drift.toFixed(1)} ${(bottom - top).toFixed(1)}`;
  }
  return d;
}

export function Coast({ lamp }: { lamp: RefObject<SVGCircleElement> }) {
  const skyline = useMemo(() => smoothPath(PROFILE), []);
  const land = `${skyline} L600 214 L0 214 Z`;
  const shading = useMemo(hachures, []);
  const [status, setStatus] = useState(() => capeSpearNow());
  useEffect(() => {
    const timer = window.setInterval(() => setStatus(capeSpearNow()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="coast">
      <span className="coast-horizon" aria-hidden="true" />
      <p className="coast-caption">
        Cape Spear, the most easterly point in Canada. {status}
      </p>
      <svg
        className="coast-land"
        viewBox="0 0 600 214"
        role="img"
        aria-label="Line drawing of the Cape Spear headland with its old and new lighthouses."
      >
        <path className="land-fill" d={land} />
        <path className="land-hachure" d={shading} />
        <path className="land-line" d={skyline} />
        <path
          className="land-line rocks"
          d="M582 212c1-3 4-4 6-2 1-2 4-2 5 0M596 212c0-2 2-3 3-1"
        />

        {/* The 1836 lighthouse: a square keeper's house with the lantern
            rising through the middle of its hipped roof. */}
        <g className="lighthouse-old" transform="translate(19 1.5)">
          <rect x="421" y="51" width="22" height="14" />
          <path d="M419 51h26l-6-5h-14z" />
          <path
            className="window"
            d="M425 54h2v3h-2zM431 54h2v3h-2zM437 54h2v3h-2zM425 59h2v3h-2zM437 59h2v3h-2z"
          />
          <path d="M431 65v-5h2v5" />
          <rect x="429.5" y="41" width="5" height="5" />
          <rect className="glass" x="429.8" y="36.5" width="4.4" height="4.5" />
          <path className="dome" d="M429.2 36.5a2.8 2.8 0 0 1 5.6 0z" />
          <path className="dome-stripe" d="M430.6 36.5v-2.1M433.4 36.5v-2.1" />
        </g>

        {/* The 1955 tower, white concrete, which carries the working light. */}
        <g className="lighthouse-new">
          <path d="M513.5 75l1-21h7l1 21z" />
          <path d="M512 54h12" />
          <rect className="glass" x="515.2" y="46" width="5.6" height="7.6" />
          <path className="mullion" d="M518 46v7.6" />
          <path d="M514.6 46h6.8l-1.2-2.6h-4.4z" />
          <circle cx="518" cy="42.4" r="0.9" />
          <circle ref={lamp} className="lamp" cx="518" cy="49.6" r="1.1" />
        </g>
        <text className="chart-note" x="527" y="49">
          Fl(3) 15s 71m
        </text>
      </svg>
    </div>
  );
}

export function CoastCaption() {
  return (
    <div className="sea">
      <svg
        className="sea-lines"
        viewBox="0 0 600 60"
        preserveAspectRatio="xMaxYMin meet"
        aria-hidden="true"
      >
        <path d="M330 7h270M410 15h190M270 24h220M520 24h80M440 34h160M350 45h140M540 45h60" />
      </svg>
    </div>
  );
}
