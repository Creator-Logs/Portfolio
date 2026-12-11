"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecTable } from "@/components/ui/SpecTable";
import { jump as j } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §6 From signal to jump (imu-jump-wearable.md; page section 05): light section. One of Ansh's jumps loops at half
// speed; the video's clock drives the plot: the IMU trace draws up to the playhead, and the detector's steps (push,
// take-off, free fall, landing, height) appear as the playhead reaches the moments flight.py found. Below, the
// leave-one-athlete-out results. Visitors can pause on any phase: Play/Pause on the video, click a step (seeks to it
// and pauses), or drag across the plot to scrub; phones step with ‹ ›. Reduced motion: no autoplay, the finished plot
// until they interact.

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

function Plot({ tr, now, W, onSeek }: { tr: Trace; now: number; W: number; onSeek: (t: number) => void }) {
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
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full cursor-ew-resize touch-pan-y select-none"
      onPointerDown={(ev) => {
        const el = ev.currentTarget;
        const seek = (cx: number) => {
          const r = el.getBoundingClientRect();
          const vx = ((cx - r.left) / r.width) * W;
          onSeek(Math.max(0, Math.min(tr.duration - 0.01, ((vx - PAD.l) / (W - PAD.l - PAD.r)) * tr.duration)));
        };
        seek(ev.clientX);
        el.setPointerCapture(ev.pointerId);
        el.onpointermove = (m) => seek(m.clientX);
        el.onpointerup = el.onpointercancel = () => (el.onpointermove = null);
      }}
      role="img" aria-label={`IMU trace of the jump. The up-axis acceleration pushes, then plunges through 0 g at take-off; the body is in free fall for ${T} s; the landing is the largest acceleration peak. Height = g T squared over 8 = ${h} cm.`}>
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
      {/* The flight band grows from take-off with the playhead; its T label arrives with the landing. */}
      {now > e.takeoff && (
        <rect x={x(e.takeoff)} y={PAD.t} width={x(Math.min(now, e.landing)) - x(e.takeoff)} height={H - PAD.t - PAD.b} className="fill-cream" opacity={0.1} />
      )}
      <g style={show(e.landing)}>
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
      <line x1={px} x2={px} y1={PAD.t} y2={H - PAD.b} className="stroke-cream" strokeWidth={1.25} />
      <circle cx={px} cy={PAD.t} r={5} className="fill-cream" />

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

// The playhead control: a range slider spanning exactly the plot's time axis (same side padding as the SVG), so its
// knob sits under the playhead line. Ticks mark the push, take-off and landing. Keyboard: arrows step 10 ms.
function Timeline({ tr, now, W, onSeek }: { tr: Trace; now: number; W: number; onSeek: (t: number) => void }) {
  const pct = (t: number) => `${(t / tr.duration) * 100}%`;
  const ticks = [
    { t: tr.events.cross, label: "Push" },
    { t: tr.events.takeoff, label: "Take-off" },
    { t: tr.events.landing, label: "Landing" },
  ];
  return (
    <div style={{ paddingLeft: `${(PAD.l / W) * 100}%`, paddingRight: `${(PAD.r / W) * 100}%` }}>
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-brown" />
        <div className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-cream" style={{ width: pct(now) }} />
        {ticks.map((k) => (
          <span key={k.label} title={k.label} className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-cream-dim" style={{ left: pct(k.t) }} />
        ))}
        <input
          type="range"
          min={0}
          max={tr.duration}
          step={0.01}
          value={now}
          onChange={(ev) => onSeek(Number(ev.target.value))}
          aria-label="Playhead: time in the jump"
          aria-valuetext={`${now.toFixed(2)} seconds`}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-cream [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cream [&::-webkit-slider-thumb]:shadow-[0_0_0_4px_var(--color-ink)]"
        />
      </div>
      <p className="type-label flex justify-between tabular-nums text-grey-brown">
        <span>Playhead</span>
        <span className="text-cream">{`${now.toFixed(2)} s / ${tr.duration.toFixed(2)} s`}</span>
      </p>
    </div>
  );
}

export function JumpSection() {
  const tr = useTrace();
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false); // the visitor paused it: don't auto-resume on scroll
  const [now, setNow] = useState(0);
  const [paused, setPaused] = useState(true);
  const [touched, setTouched] = useState(false); // reduced motion: show the finished plot until they interact
  const [selected, setSelected] = useState<number | null>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // The video's clock drives everything: read it every frame (cheap; also while paused, so seeking redraws).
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
    const sync = () => setPaused(v.paused);
    v.addEventListener("play", sync);
    v.addEventListener("pause", sync);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("play", sync);
      v.removeEventListener("pause", sync);
    };
  }, []);

  // Plays only while on screen, unless the visitor paused it. Reduced motion: never autoplays.
  useEffect(() => {
    const v = video.current;
    const el = box.current;
    if (!v || !el || reduced) return;
    let inView = false;
    const start = () => {
      if (!inView || held.current || !v.paused) return;
      v.playbackRate = RATE;
      v.play().catch(() => {});
    };
    const io = new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView) start();
      else v.pause();
    }, { threshold: 0.3 });
    io.observe(el);
    // First load can race: a play() before the video is ready may be dropped. Try again once it can play.
    v.addEventListener("canplay", start);
    v.addEventListener("loadeddata", start);
    return () => {
      io.disconnect();
      v.removeEventListener("canplay", start);
      v.removeEventListener("loadeddata", start);
    };
  }, [reduced]);

  const at = (k: string) =>
    !tr ? Infinity : k === "start" ? 0 : k === "result" ? tr.events.landing + 0.12 : tr.events[k as keyof Trace["events"]];
  // Where a step's button seeks to: just past its moment, so its marker is drawn.
  const seekAt = (i: number) => {
    const k = j.steps[i].at;
    return k === "start" ? 0.6 : at(k) + (k === "result" ? 0.1 : j.steps[i].title === "Landing" ? 0.05 : 0.03);
  };

  const pauseAt = (t: number, step: number | null) => {
    const v = video.current;
    if (!v) return;
    held.current = true;
    setTouched(true);
    setSelected(step);
    v.pause();
    v.currentTime = t;
    setNow(t);
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    setTouched(true);
    if (v.paused) {
      held.current = false;
      setSelected(null);
      v.playbackRate = RATE;
      v.play().catch(() => {});
    } else {
      held.current = true;
      v.pause();
    }
  };
  const goTo = (i: number) => pauseAt(seekAt(i), i);

  const shown = reduced && !touched ? Infinity : now;
  const reached = j.steps.reduce((acc, s, i) => (shown >= at(s.at) ? i : acc), 0);
  const active = selected ?? reached;
  const step = j.steps[active];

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
          <button
            type="button"
            onClick={toggle}
            className="type-label absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-ink"
            aria-label={paused ? "Play the jump" : "Pause the jump"}
          >
            <span aria-hidden>{paused ? "▶" : "❚❚"}</span>
            {paused ? "Play" : "Pause"}
          </button>
        </div>
        <div className="md:col-span-9">
          {tr && <Plot tr={tr} now={shown} W={narrow ? W_NARROW : W_WIDE} onSeek={(t) => pauseAt(t, null)} />}
          {tr && <Timeline tr={tr} now={Math.min(shown, tr.duration)} W={narrow ? W_NARROW : W_WIDE} onSeek={(t) => pauseAt(t, null)} />}
          <p className="type-label mt-2 text-grey-brown max-md:hidden">Drag the playhead, click a step or drag across the plot to pause on any moment.</p>
        </div>
      </div>

      {/* Phones: only the current step, as a caption with previous / next. */}
      <div className="rule-dotted mt-6 flex items-start gap-3 py-4 md:hidden">
        <div className="min-w-0 flex-1">
          <p className="type-label text-grey-brown">
            {String(active + 1).padStart(2, "0")} · {up(step.title)}
          </p>
          <p className="type-body2 mt-2 text-cream-dim">{step.line}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => goTo((active + d + j.steps.length) % j.steps.length)}
              className="type-label flex size-10 items-center justify-center rounded-full border border-brown text-cream"
              aria-label={d < 0 ? "Previous step" : "Next step"}
            >
              {d < 0 ? "‹" : "›"}
            </button>
          ))}
        </div>
      </div>

      <ol className="mt-10 grid gap-x-6 max-md:hidden md:grid-cols-6">
        {j.steps.map((s, i) => {
          const on = shown >= at(s.at);
          return (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => goTo(i)}
                className={`block w-full border-t py-4 text-left transition-[opacity,border-color] duration-300 hover:opacity-100 ${i === active ? "border-cream" : "border-brown"} ${on ? "" : "opacity-40"}`}
              >
                <span className="type-label block text-grey-brown">
                  {String(i + 1).padStart(2, "0")} · {up(s.title)}
                </span>
                <span className="type-body2 mt-2 block text-cream-dim">{s.line}</span>
              </button>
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
