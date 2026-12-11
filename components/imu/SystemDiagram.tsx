"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { system as s } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §1 System at a glance (imu-jump-wearable.md): the two data sources (camera rig, IMU wearable) into the laptop,
// where tracking closes the loop back to the rig and sync feeds the metrics. Desktop: one SVG whose arrows draw
// themselves once when it scrolls in. Mobile: the same blocks stacked in HTML. Reduced motion: drawn from the start.

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const up = (t: string) => t.toUpperCase();

// Arrow paths in the 1200 × 560 viewBox, with draw delays (s) and arrowheads (tip + direction).
const FLOWS = [
  { d: "M300 170 H536", delay: 0 }, // rig → tracking (video)
  { d: "M300 450 H536", delay: 0.15 }, // wearable → sync (BLE)
  { d: "M504 170 V340 H536", delay: 0.45 }, // video branch → sync
  { d: "M820 410 H896", delay: 0.9 }, // sync → metrics
];
const HEADS: { x: number; y: number; dir: "r" | "d"; delay: number }[] = [
  { x: 540, y: 170, dir: "r", delay: 0.5 },
  { x: 540, y: 450, dir: "r", delay: 0.65 },
  { x: 540, y: 340, dir: "r", delay: 0.95 },
  { x: 900, y: 410, dir: "r", delay: 1.3 },
  { x: 150, y: 100, dir: "d", delay: 1.9 },
];
const RETURN = { d: "M680 110 V24 H150 V96", delay: 1.15 }; // tracking → rig (setpoints), dashed

function head(x: number, y: number, dir: "r" | "d") {
  return dir === "r" ? `${x},${y} ${x - 9},${y - 5} ${x - 9},${y + 5}` : `${x},${y} ${x - 5},${y - 9} ${x + 5},${y - 9}`;
}

function Box({ x, y, w, h, title, line, spec }: { x: number; y: number; w: number; h: number; title: string; line: string; spec?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className="fill-ink-2 stroke-brown" strokeWidth={1} />
      <text x={x + 22} y={y + 42} className="fill-cream font-display" fontSize={24} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x + 22} y={y + 68} className="fill-cream-dim font-sans" fontSize={15}>
        {line}
      </text>
      {spec && (
        <text x={x + 22} y={y + h - 22} className="fill-grey-brown font-mono" fontSize={12} letterSpacing="0.04em">
          {up(spec)}
        </text>
      )}
    </g>
  );
}

function Rows({ x, y, w, rows, gap, big }: { x: number; y: number; w: number; rows: string[]; gap: number; big?: boolean }) {
  return (
    <g>
      {rows.map((r, i) => (
        <g key={r}>
          <line x1={x} x2={x + w} y1={y + i * gap} y2={y + i * gap} className="stroke-grey-brown" strokeDasharray="1 3" />
          {big ? (
            <>
              <text x={x} y={y + i * gap + 34} className="fill-cream font-display" fontSize={21} fontWeight={700}>
                {up(r)}
              </text>
              <text x={x + w} y={y + i * gap + 33} textAnchor="end" className="fill-grey-brown font-mono" fontSize={12}>
                {String(i + 1).padStart(2, "0")}
              </text>
            </>
          ) : (
            <text x={x} y={y + i * gap + 22} className="fill-cream-dim font-mono" fontSize={12} letterSpacing="0.04em">
              {up(r)}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

function Label({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text x={x} y={y} className="fill-grey-brown font-mono" fontSize={12} letterSpacing="0.04em">
      {up(children)}
    </text>
  );
}

function Desktop({ drawn }: { drawn: boolean }) {
  const mask = useId();
  const stroke = (delay: number): React.CSSProperties => ({
    strokeDashoffset: drawn ? 0 : 1,
    transition: `stroke-dashoffset 0.8s ${EASE} ${delay}s`,
  });
  const fade = (delay: number): React.CSSProperties => ({ opacity: drawn ? 1 : 0, transition: `opacity 0.3s ease ${delay}s` });

  return (
    <svg
      viewBox="0 0 1200 560"
      className="hidden w-full md:block"
      role="img"
      aria-label={`System diagram. The camera rig sends video over USB to the laptop, where subject tracking sends setpoints back to the rig over USB serial. The IMU wearable streams over BLE at 400 Hz. On the laptop, sync puts video and IMU on one timeline, then the IMU metrics are computed: ${s.metrics.items.join(", ")}.`}
    >
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="560">
          <path d={RETURN.d} pathLength={1} strokeDasharray="1 1" fill="none" stroke="white" strokeWidth={6} style={stroke(RETURN.delay)} />
        </mask>
      </defs>

      {/* inputs */}
      <Box x={0} y={100} w={300} h={140} {...s.rig} />
      <Box x={0} y={380} w={300} h={140} {...s.wearable} />

      {/* laptop */}
      <rect x={470} y={70} width={730} height={480} rx={16} fill="none" className="stroke-grey-brown" strokeDasharray="1 4" strokeLinecap="round" />
      <Label x={494} y={100}>Laptop</Label>
      <Box x={540} y={110} w={280} h={130} title={s.tracking.title} line={s.tracking.line} spec={s.tracking.spec} />
      <Box x={540} y={300} w={280} h={220} title={s.sync.title} line={s.sync.line} />
      <Rows x={562} y={392} w={236} rows={s.sync.steps} gap={36} />
      <Box x={900} y={120} w={276} h={400} title={s.metrics.title} line={s.metrics.line} />
      <Rows x={922} y={214} w={232} rows={s.metrics.items} gap={58} big />

      {/* links */}
      <Label x={316} y={156}>{s.links.video}</Label>
      {s.links.imu.map((row, i) => (
        <Label key={row} x={316} y={418 + i * 18}>{row}</Label>
      ))}
      <Label x={170} y={50}>{s.links.setpoints}</Label>
      {FLOWS.map((f) => (
        <path key={f.d} d={f.d} pathLength={1} strokeDasharray="1 1" fill="none" className="stroke-cream-dim" strokeWidth={1.5} style={stroke(f.delay)} />
      ))}
      <path d={RETURN.d} mask={`url(#${mask})`} fill="none" className="stroke-cream-dim" strokeWidth={1.5} strokeDasharray="5 6" />
      <circle cx={504} cy={170} r={3.5} className="fill-cream-dim" style={fade(0.35)} />
      {HEADS.map((h) => (
        <polygon key={`${h.x}-${h.y}`} points={head(h.x, h.y, h.dir)} className="fill-cream-dim" style={fade(h.delay)} />
      ))}
    </svg>
  );
}

function Card({ title, line, spec, children }: { title: string; line: string; spec?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-brown bg-ink-2 p-5">
      <p className="type-h4">{title}</p>
      <p className="type-body2 mt-1 text-cream-dim">{line}</p>
      {children}
      {spec && <p className="type-label mt-3 text-grey-brown">{spec}</p>}
    </div>
  );
}

function Link({ rows }: { rows: string[] }) {
  return (
    <div className="type-label flex items-center gap-3 py-3 pl-5 text-grey-brown">
      <span aria-hidden className="text-cream-dim">↓</span>
      <span>
        {rows.map((r) => (
          <span key={r} className="block">
            {r}
          </span>
        ))}
      </span>
    </div>
  );
}

function Mobile() {
  return (
    <div className="md:hidden">
      <div className="grid gap-3">
        <Card {...s.rig} />
        <Card {...s.wearable} />
      </div>
      <Link rows={[`Rig: ${s.links.video}`, `Wearable: ${s.links.imu.join(" · ")}`]} />
      <div className="rounded-2xl border border-dotted border-grey-brown p-3">
        <p className="type-label px-2 pt-1 pb-3 text-grey-brown">Laptop</p>
        <Card {...s.tracking}>
          <p className="type-label mt-3 text-cream-dim">↺ Back to the rig: {s.links.setpoints}</p>
        </Card>
        <div className="h-3" />
        <Card title={s.sync.title} line={s.sync.line}>
          <ul className="mt-3">
            {s.sync.steps.map((t) => (
              <li key={t} className="rule-dotted type-label py-2 text-cream-dim">
                {t}
              </li>
            ))}
          </ul>
        </Card>
        <Link rows={["Synced IMU trace"]} />
        <Card title={s.metrics.title} line={s.metrics.line}>
          <ol className="mt-3">
            {s.metrics.items.map((m, i) => (
              <li key={m} className="rule-dotted flex items-baseline justify-between py-2">
                <span className="type-h4">{m}</span>
                <span className="type-label text-grey-brown">{String(i + 1).padStart(2, "0")}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

export function SystemDiagram() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  return (
    <section id="system" className="px-page scroll-mt-16 py-24 md:py-32" aria-label="System at a glance">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="01" eyebrow="System at a glance" lines={["Two sensors.", "One timeline."]} accentLast className="md:col-span-8" />
        <p className="type-body1 max-w-[40ch] text-cream-dim md:col-span-6 md:col-start-10 md:self-end">
          The rig keeps the athlete in frame, the wearable streams their motion, and the laptop lines both up into
          per-jump metrics.
        </p>
      </div>
      <div ref={ref} className="mt-14 md:mt-20">
        <Desktop drawn={seen || reduced} />
        <Mobile />
      </div>
    </section>
  );
}
