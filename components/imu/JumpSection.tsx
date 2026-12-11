"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecTable } from "@/components/ui/SpecTable";
import { jump as j } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §6 From signal to jump (imu-jump-wearable.md; page section 05): light section. Built for a layman (Ansh,
// 2026-12-11): the body and the signal share ONE time axis. Top: the video (phase pill) + live readouts (phase,
// vertical acceleration, air time, height). Below, one timeline: a filmstrip of frames at their times, the vertical
// acceleration with labelled phase bands, and a slider with snap points; one playhead runs through all of it.
// It plays itself (half speed, looping) while idle and on screen; any touch hands control to the visitor, and it
// resumes after a few idle seconds. A Pause / Play button holds it paused until Play (Ansh, 2026-12-11). After landing the readouts show the physics (h = g·T²/8 with the numbers).
// Underneath: only the held-out athlete results (Ansh, 2026-12-11: technical cards removed).

type Trace = {
  duration: number;
  t: number[];
  ax: number[];
  ay: number[];
  az: number[];
  vert: number[];
  events: { push_start: number; cross: number; takeoff: number; landing: number; land_peak: number };
  flight_s: number;
  height_m: number;
};

const RATE = 0.5;
const IDLE_MS = 6000;
const GMIN = -5;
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

// Phases on the time axis, from the detector's events.
function phasesOf(tr: Trace) {
  const e = tr.events;
  const settle = Math.min(tr.duration, e.landing + 0.25);
  return [
    { name: "Run-up", a: 0, b: e.push_start, fill: 0 },
    { name: "Push", a: e.push_start, b: e.takeoff, fill: 0.07 },
    { name: "In the air", a: e.takeoff, b: e.landing, fill: 0.14 },
    { name: "Landing", a: e.landing, b: settle, fill: 0.07 },
    { name: "Recovery", a: settle, b: tr.duration, fill: 0 },
  ];
}
function snapTimes(tr: Trace): Record<string, number> {
  const e = tr.events;
  return {
    Push: (e.push_start + e.takeoff) / 2 + 0.06,
    "Take-off": e.takeoff + 0.015,
    "In the air": (e.takeoff + e.landing) / 2,
    Landing: e.landing + 0.03,
  };
}
const valueAt = (tr: Trace, now: number) => {
  let i = 0;
  while (i < tr.t.length - 1 && tr.t[i + 1] <= now) i++;
  return tr.vert[i];
};

// ---- the shared timeline ----------------------------------------------------------------------------------------
function Chart({ tr, now, W, H }: { tr: Trace; now: number; W: number; H: number }) {
  const x = (t: number) => (t / tr.duration) * W;
  const y = (g: number) => 22 + ((GMAX - g) / (GMAX - GMIN)) * (H - 30);
  const path = useMemo(
    () => tr.vert.map((g, i) => `${i ? "L" : "M"}${x(tr.t[i]).toFixed(1)} ${y(Math.max(GMIN, Math.min(GMAX, g))).toFixed(1)}`).join(""),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tr, W, H],
  );
  const ph = phasesOf(tr);
  const fs = W < 800 ? 15 : 12;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Vertical acceleration through the jump, with the run-up, push, air time and landing marked.">
      {ph.map((p) => (
        <g key={p.name}>
          <rect x={x(p.a)} y={0} width={x(p.b) - x(p.a)} height={H} className="fill-cream" opacity={p.fill} />
          {p.name !== "Recovery" && (
            <text x={(x(p.a) + x(p.b)) / 2} y={14} textAnchor="middle" className="fill-cream-dim font-mono" fontSize={fs} letterSpacing="0.04em">
              {up(W < 800 && p.name === "In the air" ? "Air" : p.name)}
            </text>
          )}
        </g>
      ))}
      {[0, 1].map((g) => (
        <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} className="stroke-grey-brown" strokeDasharray="4 5" opacity={0.6} />
      ))}
      <path d={path} fill="none" className="stroke-cream" strokeWidth={2.25} strokeLinejoin="round" />
      {/* peaks above the chart's range: the line is clipped, so label the real value */}
      {(() => {
        let k = 0;
        tr.vert.forEach((g, i) => (g > tr.vert[k] ? (k = i) : 0));
        return tr.vert[k] > GMAX ? (
          <text x={x(tr.t[k]) + 6} y={y(GMAX) + fs} className="fill-cream font-mono" fontSize={fs}>
            {`↑ ${tr.vert[k].toFixed(0)} g`}
          </text>
        ) : null;
      })()}
      {/* reference labels over the trace, with a ground-coloured halo so they stay readable */}
      <g className="fill-grey-brown stroke-ink font-mono" fontSize={fs} strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
        <text x={6} y={y(1) - 5}>1 g · standing</text>
        <text x={6} y={y(0) + fs + 3}>0 g · weightless</text>
      </g>
      <line x1={x(now)} x2={x(now)} y1={0} y2={H} className="stroke-cream" strokeWidth={1.5} />
      <circle cx={x(now)} cy={y(Math.max(GMIN, Math.min(GMAX, valueAt(tr, now))))} r={5} className="fill-cream" />
    </svg>
  );
}

function Filmstrip({ tr, now }: { tr: Trace; now: number }) {
  const n = j.strip.n;
  const cur = Math.min(n - 1, Math.floor((now / tr.duration) * n));
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className={`aspect-[3/4] bg-no-repeat md:aspect-square transition-opacity duration-200 ${i === cur ? "opacity-100" : "opacity-45"}`}
          style={{ backgroundImage: `url(${j.strip.src})`, backgroundSize: `${n * 100}% auto`, backgroundPosition: `${(i / (n - 1)) * 100}% 35%` }}
        />
      ))}
    </div>
  );
}

export function JumpSection() {
  const tr = useTrace();
  const reduced = useReducedMotion();
  const narrow = useNarrow();
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inView = useRef(false);
  const driving = useRef(false); // the visitor has control (resumes after IDLE_MS)
  const held = useRef(false); // the visitor pressed Pause: stays paused until they press Play
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);

  const autoplay = () => {
    const v = video.current;
    if (!v || reduced || held.current || driving.current || !inView.current) return;
    v.playbackRate = RATE;
    v.play().catch(() => {});
  };

  // The clock follows the video every frame (also while paused, so seeking redraws).
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      if (v.currentTime !== last) setNow((last = v.currentTime));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const sync = () => setPlaying(!v.paused);
    v.addEventListener("play", sync);
    v.addEventListener("pause", sync);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("play", sync);
      v.removeEventListener("pause", sync);
    };
  }, []);

  // Self-play while idle and on screen (not under reduced motion: it parks mid-air instead).
  useEffect(() => {
    const v = video.current;
    const el = box.current;
    if (!v || !el) return;
    if (reduced) {
      if (tr) v.currentTime = (tr.events.takeoff + tr.events.landing) / 2;
      return;
    }
    const io = new IntersectionObserver(([en]) => {
      inView.current = en.isIntersecting;
      if (en.isIntersecting) autoplay();
      else v.pause();
    }, { threshold: 0.25 });
    io.observe(el);
    v.addEventListener("canplay", autoplay);
    return () => {
      io.disconnect();
      v.removeEventListener("canplay", autoplay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, tr]);

  // Any touch: the visitor drives; after a few idle seconds it plays itself again.
  const seek = (t: number) => {
    const v = video.current;
    if (!v) return;
    driving.current = true;
    v.pause();
    v.currentTime = t;
    setNow(t);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (held.current) return; // paused by the visitor: no auto-resume
    idleTimer.current = setTimeout(() => {
      driving.current = false;
      autoplay();
    }, IDLE_MS);
  };
  // Pause / Play: Pause holds until Play (no auto-resume); Play hands it back to self-play.
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (v.paused) {
      held.current = false;
      driving.current = false;
      if (tr && v.currentTime >= tr.duration - 0.05) v.currentTime = 0;
      v.playbackRate = RATE;
      v.play().catch(() => {});
    } else {
      held.current = true;
      v.pause();
    }
  };
  useEffect(
    () => () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    },
    [],
  );

  const ph = tr ? phasesOf(tr) : [];
  const phase = ph.find((p) => now >= p.a && now < p.b)?.name ?? "Recovery";
  const e = tr?.events;
  const air = e ? Math.max(0, Math.min(now, e.landing) - e.takeoff) : 0;
  const landed = e ? now >= e.landing : false;
  // Jump height in inches (Ansh, 2026-12-11); one decimal so the equation's numbers add up. g = 386.09 in/s².
  const inches = tr ? (tr.height_m / 0.0254).toFixed(1) : "0";
  const T = tr ? tr.flight_s : 0;
  const snaps = tr ? snapTimes(tr) : {};
  const pct = (t: number) => (tr ? `${(t / tr.duration) * 100}%` : "0%");

  return (
    <section id="jump" data-nav-theme="light" className="tone-light px-page scroll-mt-16 py-24 md:py-32" aria-label="From signal to jump">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="05" eyebrow="From signal to jump" lines={["One jump,", "as the sensor sees it."]} accentLast className="md:col-span-8" />
        <p className="type-body1 max-w-[40ch] text-cream-dim md:col-span-6 md:col-start-10 md:self-end">{j.intro}</p>
      </div>

      <div ref={box} className="mt-12 md:mt-16">
        {/* Video + live readouts */}
        <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
          <div className="relative md:col-span-6">
            <video
              ref={video}
              className="aspect-video w-full rounded-xl bg-ink-2 object-cover"
              poster={j.video.poster}
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Ansh doing an approach jump in a gym, filmed by the tracking camera rig, at half speed"
            >
              <source src={j.video.mp4} type="video/mp4" />
              <source src={j.video.webm} type="video/webm" />
            </video>
            <span className="type-label absolute left-3 top-3 rounded-full bg-cream px-3 py-1.5 text-ink">{phase}</span>
          </div>

          <dl className="grid grid-cols-2 content-center gap-x-6 md:col-span-10">
            <div className="rule-dotted py-3 md:py-4">
              <dt className="type-label text-grey-brown">Phase</dt>
              <dd className="type-h3 mt-1 normal-case">{phase}</dd>
            </div>
            <div className="rule-dotted py-3 md:py-4">
              <dt className="type-label text-grey-brown">Vertical acceleration</dt>
              <dd className="type-h3 mt-1 normal-case tabular-nums">{tr ? `${(Math.abs(valueAt(tr, now)) < 0.05 ? 0 : valueAt(tr, now)).toFixed(1)} g` : "–"}</dd>
            </div>
            <div className="rule-dotted py-3 md:py-4">
              <dt className="type-label text-grey-brown">Air time</dt>
              <dd className="type-h3 mt-1 normal-case tabular-nums">{e && now >= e.takeoff ? `${air.toFixed(2)} s` : "–"}</dd>
            </div>
            <div className="rule-dotted py-3 md:py-4">
              <dt className="type-label text-grey-brown">Jump height</dt>
              <dd className="type-h3 mt-1 normal-case">{landed ? `${inches} in` : "–"}</dd>
            </div>
            <p className={`type-body2 col-span-2 pt-3 text-cream-dim transition-opacity duration-300 ${landed ? "opacity-100" : "opacity-0 max-md:hidden"}`}>
              <span className="type-body1 font-mono text-cream">
                h = g·T² / 8 = 386 in/s² × ({T.toFixed(3)} s)² / 8 = {inches} in
              </span>
            </p>
          </dl>
        </div>

        {/* One timeline: filmstrip, signal, slider, all on the same time axis */}
        {tr && (
          <div className="mt-6 md:mt-8">
            <div className="relative overflow-hidden rounded-xl">
              <Filmstrip tr={tr} now={now} />
              <div className="pointer-events-none absolute inset-y-0 w-px bg-cream" style={{ left: pct(now) }} />
            </div>
            <div className="mt-1">
              <Chart tr={tr} now={now} W={narrow ? 560 : 1200} H={narrow ? 220 : 124} />
            </div>
            <div className="relative mt-2 h-8">
              <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-brown" />
              <div className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-cream" style={{ width: pct(now) }} />
              {Object.values(snaps).map((t, i) => (
                <span key={i} className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-cream-dim" style={{ left: pct(t) }} />
              ))}
              <input
                type="range"
                min={0}
                max={tr.duration}
                step={0.005}
                value={now}
                onChange={(ev) => seek(Number(ev.target.value))}
                aria-label="Time in the jump"
                aria-valuetext={`${now.toFixed(2)} seconds, ${phase}`}
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-cream [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cream [&::-webkit-slider-thumb]:shadow-[0_0_0_4px_var(--color-ink)]"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause the timeline" : "Play the timeline"}
                className="type-label mr-3 flex items-center gap-2 rounded-full bg-cream px-4 py-1.5 text-ink"
              >
                <span aria-hidden>{playing ? "❚❚" : "▶"}</span>
                {playing ? "Pause" : "Play"}
              </button>
              <span className="type-label mr-2 text-grey-brown">Jump to</span>
              {j.snaps.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => seek(snaps[name])}
                  className={`type-label rounded-full border px-3 py-1.5 transition-colors ${phase === name || (name === "Take-off" && Math.abs(now - snaps[name]) < 0.05) ? "border-cream bg-cream text-ink" : "border-brown text-cream hover:border-cream"}`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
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
