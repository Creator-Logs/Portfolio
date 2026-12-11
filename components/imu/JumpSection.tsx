"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecTable } from "@/components/ui/SpecTable";
import { jump as j } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §6 From signal to jump (imu-jump-wearable.md; page section 05): light section, told as a scroll story for a
// layman (Ansh, 2026-12-11). A sticky stage (the jump video above a chart) sits beside steps that scroll by. Part 1:
// the IMU's three axes -> its orientation (a gizmo driven by the logged quaternion) -> rotated into the room, keep the
// vertical. Part 2: on the vertical trace only, push -> take-off -> in the air (stopwatch) -> landing -> height.
// Each step plays the video forward at half speed to its moment and freezes there (scrolling back jumps straight
// there). Reduced motion: no playing, the video jumps to each moment.

type Trace = {
  duration: number;
  t: number[];
  ax: number[];
  ay: number[];
  az: number[];
  vert: number[];
  q_t: number[];
  q: [number, number, number, number][];
  events: { push_start: number; cross: number; takeoff: number; landing: number; land_peak: number };
  flight_s: number;
  height_m: number;
  peaks: { push_g: number; landing_g: number };
};
type Mode = "axes" | "tilt" | "vertical" | "push" | "takeoff" | "air" | "landing" | "height";
const ORDER: Mode[] = ["axes", "tilt", "vertical", "push", "takeoff", "air", "landing", "height"];

const RATE = 0.5;
const H = 330;
// Desktop keeps a right margin outside the plot for the reference labels and the stopwatch / height readout.
const padOf = (W: number) => ({ l: 46, r: W < 800 ? 14 : 150, t: 34, b: 28 });
const GMIN = -6;
const GMAX = 10;
const up = (s: string) => s.toUpperCase();

function useTrace() {
  const [trace, setTrace] = useState<Trace | null>(null);
  useEffect(() => {
    let live = true;
    fetch(j.trace)
      .then((r) => r.json())
      .then((d: Trace) => live && setTrace(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return trace;
}

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

// ---- tilt gizmo: the sensor's axes turned by its orientation (body -> world quaternion), drawn in a fixed 3D view --
function rotate([w, x, y, z]: [number, number, number, number], v: [number, number, number]): [number, number, number] {
  // v + 2 u × (u × v + w v), u = (x, y, z)
  const [vx, vy, vz] = v;
  const cx = y * vz - z * vy + w * vx;
  const cy = z * vx - x * vz + w * vy;
  const cz = x * vy - y * vx + w * vz;
  return [vx + 2 * (y * cz - z * cy), vy + 2 * (z * cx - x * cz), vz + 2 * (x * cy - y * cx)];
}
const proj = ([x, y, z]: [number, number, number]) => [-0.82 * y + 0.42 * x, -0.86 * z + 0.3 * x] as const;

function Gizmo({ tr, now, big }: { tr: Trace; now: number; big: boolean }) {
  let i = 0;
  while (i < tr.q_t.length - 1 && tr.q_t[i + 1] <= now) i++;
  const q = tr.q[i];
  const L = 46;
  const axes: { v: [number, number, number]; label: string; cls: string; w: number }[] = [
    { v: [1, 0, 0], label: "X", cls: "stroke-grey-brown fill-grey-brown", w: 2 },
    { v: [0, 1, 0], label: "Y", cls: "stroke-cream-dim fill-cream-dim", w: 2 },
    { v: [0, 0, 1], label: "Z", cls: "stroke-cream fill-cream", w: 2.5 },
  ];
  return (
    <div className={`rounded-xl bg-ink-2 p-2 transition-transform duration-500 ${big ? "scale-105" : "scale-95"}`}>
      <svg viewBox="-70 -70 140 140" className="size-24 md:size-32" aria-hidden>
        <line x1={0} y1={0} x2={0} y2={-58} className="stroke-brown" strokeWidth={1.5} strokeDasharray="3 4" />
        <text x={4} y={-58} className="fill-grey-brown font-mono" fontSize={10}>
          UP
        </text>
        {axes.map((a) => {
          const [sx, sy] = proj(rotate(q, a.v));
          return (
            <g key={a.label} className={a.cls}>
              <line x1={0} y1={0} x2={sx * L} y2={sy * L} strokeWidth={a.w} strokeLinecap="round" />
              <text x={sx * (L + 10)} y={sy * (L + 10) + 4} textAnchor="middle" className="font-mono" stroke="none" fontSize={12}>
                {a.label}
              </text>
            </g>
          );
        })}
        <circle r={3} className="fill-cream" />
      </svg>
      <p className="type-label text-center text-grey-brown">Sensor tilt</p>
    </div>
  );
}

// ---- the chart -----------------------------------------------------------------------------------------------
function Chart({ tr, now, mode, W }: { tr: Trace; now: number; mode: Mode; W: number }) {
  const PAD = padOf(W);
  const x = (t: number) => PAD.l + (t / tr.duration) * (W - PAD.l - PAD.r);
  const y = (g: number) => PAD.t + ((GMAX - g) / (GMAX - GMIN)) * (H - PAD.t - PAD.b);
  const paths = useMemo(() => {
    const p = (v: number[]) => v.map((g, i) => `${i ? "L" : "M"}${x(tr.t[i]).toFixed(1)} ${y(g).toFixed(1)}`).join("");
    return { ax: p(tr.ax), ay: p(tr.ay), az: p(tr.az), vert: p(tr.vert) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tr, W]);
  const k = ORDER.indexOf(mode);
  const from = (m: Mode) => k >= ORDER.indexOf(m);
  const e = tr.events;
  const fade = (on: boolean, o = 1): React.CSSProperties => ({ opacity: on ? o : 0, transition: "opacity 0.5s ease" });
  const px = x(Math.min(now, tr.duration));
  const axesOn = k <= ORDER.indexOf("vertical");
  const axesDim = mode === "vertical";
  const flightNow = Math.max(0, Math.min(now, e.landing) - e.takeoff);
  const h = Math.round(tr.height_m * 100);
  const narrow = W < 800;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Chart of the jump's acceleration. ${j.story[k].title}.`}>
      <defs>
        <clipPath id="jump-plot">
          <rect x={PAD.l} y={0} width={Math.max(0, px - PAD.l)} height={H} />
        </clipPath>
      </defs>

      {/* grid: 0 g and 1 g matter; once we're vertical, their meaning is spelled out */}
      {[-5, 0, 1, 5, 10].map((g) => (
        <g key={g}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} className="stroke-brown" strokeDasharray={g === 0 || g === 1 ? "4 5" : "1 5"} />
          {g !== 1 && (
            <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" className="fill-grey-brown font-mono" fontSize={12}>
              {g} g
            </text>
          )}
        </g>
      ))}
      <g style={fade(from("vertical") && !narrow)} className="fill-grey-brown font-mono" fontSize={11} letterSpacing="0.04em">
        <text x={W - PAD.r + 10} y={y(1) - 4}>1 G · STANDING</text>
        <text x={W - PAD.r + 10} y={y(0) + 12}>0 G · WEIGHTLESS</text>
      </g>

      {/* part 2 overlays */}
      <g style={fade(from("push"))}>
        <rect x={x(e.push_start)} y={PAD.t} width={x(e.cross) - x(e.push_start)} height={H - PAD.t - PAD.b} className="fill-cream" opacity={0.07} />
        <text x={(x(e.push_start) + x(e.cross)) / 2} y={PAD.t - 10} textAnchor="middle" className="fill-cream-dim font-mono" fontSize={12} letterSpacing="0.04em">
          PUSH
        </text>
      </g>
      {from("air") && now > e.takeoff && (
        <rect x={x(e.takeoff)} y={PAD.t} width={x(Math.min(now, e.landing)) - x(e.takeoff)} height={H - PAD.t - PAD.b} className="fill-cream" opacity={0.1} />
      )}
      <g style={fade(from("air"))}>
        <text x={(x(e.takeoff) + x(e.landing)) / 2} y={PAD.t - 10} textAnchor="middle" className="fill-cream font-mono" fontSize={12} letterSpacing="0.04em">
          IN THE AIR
        </text>
      </g>
      <g style={fade(from("takeoff"))}>
        <line x1={x(e.takeoff)} x2={x(e.takeoff)} y1={PAD.t} y2={H - PAD.b} className="stroke-cream" strokeWidth={1.5} />
        <text x={x(e.takeoff) - 6} y={y(-4.6)} textAnchor="end" className="fill-cream font-mono" fontSize={12} letterSpacing="0.04em">
          TAKE-OFF
        </text>
      </g>
      <g style={fade(from("landing"))}>
        <line x1={x(e.landing)} x2={x(e.landing)} y1={PAD.t} y2={H - PAD.b} className="stroke-cream" strokeWidth={1.5} />
        <text x={x(e.landing) + 6} y={y(-4.6)} className="fill-cream font-mono" fontSize={12} letterSpacing="0.04em">
          LANDING
        </text>
      </g>

      {/* traces, drawn up to the playhead */}
      <g clipPath="url(#jump-plot)">
        <g style={fade(axesOn, axesDim ? 0.18 : 1)}>
          <path d={paths.ax} fill="none" className="stroke-grey-brown" strokeWidth={1.25} strokeDasharray="6 4" />
          <path d={paths.ay} fill="none" className="stroke-cream-dim" strokeWidth={1.25} strokeDasharray="2 3" />
          <path d={paths.az} fill="none" className="stroke-cream-dim" strokeWidth={1.5} />
        </g>
        <path d={paths.vert} fill="none" className="stroke-cream" strokeWidth={2} style={fade(from("vertical"))} />
      </g>
      <line x1={px} x2={px} y1={PAD.t} y2={H - PAD.b} className="stroke-cream-dim" strokeWidth={1} strokeDasharray="2 3" />

      {/* legend: the three sensor axes, then the vertical */}
      <g className="font-mono" fontSize={11} letterSpacing="0.04em">
        <g style={fade(axesOn && !axesDim)}>
          <line x1={PAD.l + 8} x2={PAD.l + 30} y1={y(9)} y2={y(9)} className="stroke-grey-brown" strokeWidth={1.25} strokeDasharray="6 4" />
          <text x={PAD.l + 36} y={y(9) + 4} className="fill-cream-dim">X</text>
          <line x1={PAD.l + 56} x2={PAD.l + 78} y1={y(9)} y2={y(9)} className="stroke-cream-dim" strokeWidth={1.25} strokeDasharray="2 3" />
          <text x={PAD.l + 84} y={y(9) + 4} className="fill-cream-dim">Y</text>
          <line x1={PAD.l + 104} x2={PAD.l + 126} y1={y(9)} y2={y(9)} className="stroke-cream-dim" strokeWidth={1.5} />
          <text x={PAD.l + 132} y={y(9) + 4} className="fill-cream-dim">Z · SENSOR AXES</text>
        </g>
        <g style={fade(!axesOn || axesDim)}>
          <line x1={PAD.l + 8} x2={PAD.l + 30} y1={y(9)} y2={y(9)} className="stroke-cream" strokeWidth={2} />
          <text x={PAD.l + 36} y={y(9) + 4} className="fill-cream">VERTICAL ACCELERATION</text>
        </g>
      </g>

      {/* stopwatch while in the air, then the height: in the right margin on desktop, top-right on phones */}
      {(() => {
        const rx = narrow ? W - PAD.r - 4 : W - PAD.r + 10;
        const anchor = narrow ? "end" : "start";
        return (
          <>
            <g style={fade(from("air") && mode !== "height")}>
              <text x={rx} y={y(7.4)} textAnchor={anchor} className="fill-cream font-display tabular-nums" fontSize={34} fontWeight={800}>
                {`${flightNow.toFixed(2)} s`}
              </text>
              <text x={rx} y={y(7.4) + 20} textAnchor={anchor} className="fill-grey-brown font-mono" fontSize={11} letterSpacing="0.04em">
                TIME IN THE AIR
              </text>
            </g>
            <g style={fade(mode === "height")}>
              <text x={rx} y={y(7.4)} textAnchor={anchor} className="fill-cream font-display" fontSize={34} fontWeight={800}>
                {`${h} cm`}
              </text>
              <text x={rx} y={y(7.4) + 20} textAnchor={anchor} className="fill-grey-brown font-mono" fontSize={11} letterSpacing="0.04em">
                JUMP HEIGHT
              </text>
            </g>
          </>
        );
      })()}
    </svg>
  );
}

// Height ruler: a bar that fills to the jump height (0-80 cm scale), shown on the last step.
function Ruler({ cm, on }: { cm: number; on: boolean }) {
  const max = 80;
  return (
    <div className={`flex items-end gap-2 transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"}`} aria-hidden>
      <div className="relative h-24 w-3 overflow-hidden rounded-full bg-brown md:h-32">
        <div className="absolute inset-x-0 bottom-0 rounded-full bg-cream transition-[height] duration-1000" style={{ height: on ? `${(cm / max) * 100}%` : "0%" }} />
      </div>
      <div className="type-label flex h-24 flex-col justify-between text-grey-brown md:h-32">
        <span>80 cm</span>
        <span>40</span>
        <span>0</span>
      </div>
    </div>
  );
}

export function JumpSection() {
  const tr = useTrace();
  const reduced = useReducedMotion();
  const narrow = useNarrow();
  const video = useRef<HTMLVideoElement>(null);
  const stepsRef = useRef<(HTMLDivElement | null)[]>([]);
  const target = useRef(0);
  const [now, setNow] = useState(0);
  const [step, setStep] = useState(0);
  const mode = j.story[step].mode as Mode;

  const holdOf = (i: number) => {
    const h = j.story[i].hold as { t?: number; at?: keyof Trace["events"]; d?: number };
    if (h.t !== undefined || !tr) return h.t ?? 0;
    return tr.events[h.at!] + (h.d ?? 0);
  };

  // Which step is in the middle of the screen.
  useEffect(() => {
    const els = stepsRef.current.filter(Boolean) as HTMLDivElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) setStep(Number((en.target as HTMLElement).dataset.i));
      },
      { rootMargin: narrow ? "-62% 0px -30% 0px" : "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [narrow]);

  // A new step: play forward to its moment (or jump back), then hold.
  useEffect(() => {
    const v = video.current;
    if (!v || !tr) return;
    const t = holdOf(step);
    target.current = t;
    if (reduced || t < v.currentTime - 0.02) {
      v.pause();
      v.currentTime = t;
    } else if (t > v.currentTime + 0.02) {
      v.playbackRate = RATE;
      v.play().catch(() => {
        v.currentTime = t;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, tr, reduced]);

  // The clock: follow the video, stop it at the step's moment.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      if (!v.paused && v.currentTime >= target.current) {
        v.pause();
        v.currentTime = target.current;
      }
      if (v.currentTime !== last) setNow((last = v.currentTime));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const s = j.story[step];

  return (
    <section id="jump" data-nav-theme="light" className="tone-light px-page scroll-mt-16 py-24 md:py-32" aria-label="From signal to jump">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="05" eyebrow="From signal to jump" lines={["Finding the jump", "in the IMU stream."]} accentLast className="md:col-span-8" />
        <p className="type-body1 max-w-[40ch] text-cream-dim md:col-span-6 md:col-start-10 md:self-end">{j.intro}</p>
      </div>

      <div className="mt-14 md:mt-20 md:grid md:grid-cols-16 md:gap-x-6">
        {/* The stage: pinned while the steps scroll. */}
        <div className="sticky top-12 z-10 -mx-4 bg-ink px-4 pb-3 pt-3 md:top-[9vh] md:row-start-1 md:self-start md:col-span-10 md:col-start-7 md:mx-0 md:h-[82vh] md:px-0 md:pb-0 md:pt-0">
          <div className="flex h-full flex-col justify-center gap-3 md:gap-5">
            <div className="flex items-end gap-4">
              <div className="relative flex-1 md:flex-none">
                <video
                  ref={video}
                  className="aspect-video w-full rounded-xl bg-ink-2 object-cover md:h-[30vh] md:w-auto"
                  poster={j.video.poster}
                  muted
                  playsInline
                  preload="auto"
                  aria-label="Ansh doing an approach jump in a garage, at half speed"
                >
                  <source src={j.video.mp4} type="video/mp4" />
                  <source src={j.video.webm} type="video/webm" />
                </video>
              </div>
              {/* Beside the video: the tilt gizmo in part 1, the height ruler at the end. */}
              {tr && ORDER.indexOf(mode) <= ORDER.indexOf("vertical") ? (
                <Gizmo tr={tr} now={now} big={mode === "tilt"} />
              ) : (
                tr && <Ruler cm={Math.round(tr.height_m * 100)} on={mode === "height"} />
              )}
            </div>
            {tr && <Chart tr={tr} now={now} mode={mode} W={narrow ? 560 : 900} />}
            {/* phones: the current step's text rides with the stage */}
            <div className="md:hidden">
              <p className="type-label text-grey-brown">
                {String(step + 1).padStart(2, "0")} · {up(s.part)}
              </p>
              <p className="type-h4 mt-1">{s.title}</p>
              <p className="type-body2 mt-1 text-cream-dim">{s.line}</p>
            </div>
          </div>
        </div>

        {/* The steps that drive it (on phones: invisible scroll spacers under the stage). */}
        <div className="md:row-start-1 md:col-span-5 md:col-start-1">
          {j.story.map((st, i) => (
            <div
              key={st.title}
              ref={(el) => {
                stepsRef.current[i] = el;
              }}
              data-i={i}
              className="flex min-h-[55vh] items-center md:min-h-[85vh]"
            >
              <div className={`transition-opacity duration-500 max-md:sr-only ${i === step ? "opacity-100" : "opacity-30"}`}>
                <p className="type-label text-grey-brown">
                  {String(i + 1).padStart(2, "0")} · {up(st.part)}
                </p>
                <p className="type-h3 mt-3">{st.title}</p>
                <p className="type-body1 mt-4 max-w-[34ch] text-cream-dim">{st.line}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-16 grid gap-6 md:mt-24 md:grid-cols-16 md:gap-x-6">
        <div className="md:col-span-6">
          <p className="type-h4">{j.results.title}</p>
          <p className="type-body2 mt-3 max-w-[44ch] text-cream-dim">{j.results.line}</p>
        </div>
        <SpecTable rows={j.results.rows} className="md:col-span-7 md:col-start-10" />
      </div>
    </section>
  );
}
