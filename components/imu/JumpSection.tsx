"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecTable } from "@/components/ui/SpecTable";
import { jump as j } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §6 From signal to jump (imu-jump-wearable.md; page section 05): light section. One of Ansh's jumps loops at half
// speed; the video's clock drives the plot: the IMU trace draws up to the playhead, and the detector's steps (push,
// take-off, free fall, landing, height) appear as the playhead reaches the moments flight.py found. Below, the
// leave-one-athlete-out results. Reduced motion: no autoplay, the finished plot with every step shown.

type Trace = {
  duration: number;
  t: number[];
  up: number[];
  amag: number[];
  events: { push_start: number; cross: number; takeoff: number; landing: number; land_peak: number };
  flight_s: number;
  height_m: number;
};

const RATE = 0.5;
const W_WIDE = 900;
const W_NARROW = 560; // phones: a narrower plot so its labels render larger
const H = 380;
const PAD = { l: 46, r: 12, t: 34, b: 30 };
const GMIN = -6;
const GMAX = 11;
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

function Plot({ tr, now, W }: { tr: Trace; now: number; W: number }) {
  const x = (t: number) => PAD.l + (t / tr.duration) * (W - PAD.l - PAD.r);
  const y = (g: number) => PAD.t + ((GMAX - g) / (GMAX - GMIN)) * (H - PAD.t - PAD.b);
  const paths = useMemo(() => {
    const p = (v: number[]) => v.map((g, i) => `${i ? "L" : "M"}${x(tr.t[i]).toFixed(1)} ${y(g).toFixed(1)}`).join("");
    return { up: p(tr.up), amag: p(tr.amag) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tr, W]);
  const e = tr.events;
  const seen = (t: number) => now >= t;
  const show = (t: number): React.CSSProperties => ({ opacity: seen(t) ? 1 : 0, transition: "opacity 0.25s ease" });
  const px = x(Math.min(now, tr.duration));
  const T = tr.flight_s.toFixed(2);
  const h = Math.round(tr.height_m * 100);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`IMU trace of the jump. The up-axis acceleration pushes, then plunges through 0 g at take-off; the body is in free fall for ${T} s; the landing is the largest acceleration peak. Height = g T squared over 8 = ${h} cm.`}>
      <defs>
        <clipPath id="jump-reveal">
          <rect x={0} y={0} width={px} height={H} />
        </clipPath>
      </defs>
      {/* Axes: 0 g and 1 g reference lines, g labels, time ticks */}
      {[GMIN + 1, 0, 1, 5, 10].map((g) => (
        <g key={g}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} className="stroke-brown" strokeDasharray={g === 0 || g === 1 ? "4 5" : "1 5"} />
          {g !== 1 && (
            <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" className="fill-grey-brown font-mono" fontSize={12}>
              {g} g
            </text>
          )}
        </g>
      ))}
      {(W < W_WIDE ? [0, 1, 2] : [0, 0.5, 1, 1.5, 2, 2.5]).map((s) => (
        <text key={s} x={x(s)} y={H - 8} textAnchor="middle" className="fill-grey-brown font-mono" fontSize={12}>
          {s.toFixed(1)} s
        </text>
      ))}

      {/* Bands and markers, each appearing when the video reaches it */}
      <g style={show(e.cross)}>
        <rect x={x(e.push_start)} y={PAD.t} width={x(e.cross) - x(e.push_start)} height={H - PAD.t - PAD.b} className="fill-cream" opacity={0.06} />
        <text x={(x(e.push_start) + x(e.cross)) / 2} y={PAD.t - 10} textAnchor="middle" className="fill-cream-dim font-mono" fontSize={12} letterSpacing="0.04em">
          PUSH
        </text>
      </g>
      <g style={show(e.landing)}>
        <rect x={x(e.takeoff)} y={PAD.t} width={x(e.landing) - x(e.takeoff)} height={H - PAD.t - PAD.b} className="fill-cream" opacity={0.1} />
        <text x={(x(e.takeoff) + x(e.landing)) / 2} y={PAD.t - 10} textAnchor="middle" className="fill-cream font-mono" fontSize={12} letterSpacing="0.04em">
          {W < W_WIDE ? "FLIGHT" : `FLIGHT · T = ${T} s`}
        </text>
      </g>
      <g style={show(e.takeoff)}>
        <line x1={x(e.takeoff)} x2={x(e.takeoff)} y1={PAD.t} y2={H - PAD.b} className="stroke-cream" strokeWidth={1.5} />
        <text x={x(e.takeoff) - 6} y={y(-5)} textAnchor="end" className="fill-cream font-mono" fontSize={12} letterSpacing="0.04em">
          TAKE-OFF
        </text>
      </g>
      <g style={show(e.landing)}>
        <line x1={x(e.landing)} x2={x(e.landing)} y1={PAD.t} y2={H - PAD.b} className="stroke-cream" strokeWidth={1.5} />
        <text x={x(e.landing) + 6} y={y(-5)} className="fill-cream font-mono" fontSize={12} letterSpacing="0.04em">
          LANDING
        </text>
      </g>

      {/* The stream, drawn up to the playhead */}
      <g clipPath="url(#jump-reveal)">
        <path d={paths.amag} fill="none" className="stroke-grey-brown" strokeWidth={1.25} />
        <path d={paths.up} fill="none" className="stroke-cream" strokeWidth={1.75} />
      </g>
      <line x1={px} x2={px} y1={PAD.t} y2={H - PAD.b} className="stroke-cream-dim" strokeWidth={1} strokeDasharray="2 3" />

      {/* Legend */}
      <g className="font-mono" fontSize={12} letterSpacing="0.04em">
        <line x1={PAD.l + 10} x2={PAD.l + 34} y1={y(10)} y2={y(10)} className="stroke-cream" strokeWidth={1.75} />
        <text x={PAD.l + 42} y={y(10) + 4} className="fill-cream-dim">UP AXIS</text>
        <line x1={PAD.l + 120} x2={PAD.l + 144} y1={y(10)} y2={y(10)} className="stroke-grey-brown" strokeWidth={1.25} />
        <text x={PAD.l + 152} y={y(10) + 4} className="fill-cream-dim">|a|</text>
      </g>

      {/* Result, after the landing */}
      <g style={show(e.landing + 0.12)}>
        <text x={W - PAD.r - 4} y={y(8.6)} textAnchor="end" className="fill-cream font-display" fontSize={30} fontWeight={800}>
          {`h = ${h} cm`}
        </text>
        <text x={W - PAD.r - 4} y={y(8.6) + 22} textAnchor="end" className="fill-cream-dim font-mono" fontSize={12} letterSpacing="0.04em">
          {`g·T²/8, T = ${T} s`}
        </text>
      </g>
    </svg>
  );
}

export function JumpSection() {
  const tr = useTrace();
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);
  const [paused, setPaused] = useState(false);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // The video's clock drives everything. Play only while on screen; reduced motion: no autoplay, finished plot.
  useEffect(() => {
    const v = video.current;
    const el = box.current;
    if (!v || !el) return;
    if (reduced) {
      v.pause();
      setPaused(true);
      return;
    }
    let raf = 0;
    const tick = () => {
      setNow(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        v.playbackRate = RATE;
        v.play().then(() => setPaused(false)).catch(() => setPaused(true));
        raf = requestAnimationFrame(tick);
      } else {
        v.pause();
        cancelAnimationFrame(raf);
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  const play = () => {
    const v = video.current;
    if (!v) return;
    v.playbackRate = RATE;
    v.play().then(() => setPaused(false)).catch(() => {});
    const tick = () => {
      setNow(v.currentTime);
      if (!v.paused) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const shown = reduced && paused ? Infinity : now;
  const at = (k: string) =>
    !tr ? Infinity : k === "start" ? 0 : k === "result" ? tr.events.landing + 0.12 : tr.events[k as keyof Trace["events"]];
  const active = j.steps.reduce((acc, s, i) => (shown >= at(s.at) ? i : acc), 0);

  return (
    <section id="jump" data-nav-theme="light" className="tone-light px-page scroll-mt-16 py-24 md:py-32" aria-label="From signal to jump">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="05" eyebrow="From signal to jump" lines={["Finding the jump", "in the IMU stream."]} accentLast className="md:col-span-8" />
        <p className="type-body1 max-w-[40ch] text-cream-dim md:col-span-6 md:col-start-10 md:self-end">{j.intro}</p>
      </div>

      <div ref={box} className="mt-14 grid items-center gap-8 md:mt-20 md:grid-cols-16 md:gap-x-6">
        <div className="relative md:col-span-7">
          <video
            ref={video}
            className="aspect-video w-full rounded-xl bg-ink-2 object-cover"
            poster={j.video.poster}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Ansh doing an approach jump in a garage, at half speed"
          >
            <source src={j.video.mp4} type="video/mp4" />
            <source src={j.video.webm} type="video/webm" />
          </video>
          {paused && (
            <button type="button" onClick={play} className="type-label absolute bottom-3 left-3 rounded-full bg-cream px-4 py-2 text-ink">
              Play
            </button>
          )}
        </div>
        <div className="md:col-span-9">{tr && <Plot tr={tr} now={shown} W={narrow ? W_NARROW : W_WIDE} />}</div>
      </div>

      {/* Phones: only the current step, as a caption under the plot. */}
      <div className="rule-dotted mt-6 py-4 md:hidden" aria-live="off">
        <p className="type-label text-grey-brown">
          {String(active + 1).padStart(2, "0")} · {up(j.steps[active].title)}
        </p>
        <p className="type-body2 mt-2 text-cream-dim">{j.steps[active].line}</p>
      </div>

      <ol className="mt-10 grid gap-x-6 max-md:hidden md:grid-cols-6">
        {j.steps.map((s, i) => {
          const on = shown >= at(s.at);
          return (
            <li
              key={s.title}
              className={`border-t py-4 transition-colors duration-300 ${i === active ? "border-cream" : "border-brown"} ${on ? "" : "opacity-40"}`}
            >
              <p className="type-label text-grey-brown">
                {String(i + 1).padStart(2, "0")} · {up(s.title)}
              </p>
              <p className="type-body2 mt-2 text-cream-dim">{s.line}</p>
            </li>
          );
        })}
      </ol>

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
