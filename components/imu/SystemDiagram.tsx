"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { system as s } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §1 System at a glance (imu-jump-wearable.md): the flow only. Camera rig and wearable (real renders) feed a
// drawn laptop; on its screen, tracking aims the camera back at the athlete and sync feeds the metrics.
// Desktop: one SVG whose arrows draw in once on scroll-in. Mobile: the same blocks stacked. Reduced motion: drawn.

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const up = (t: string) => t.toUpperCase();
const W = 1230;
const H = 590;
const TOP = -16; // viewBox starts above 0 so the "aims the camera" label fits above its arrow (y 14)

// Arrows in the viewBox, with draw delays (s) and arrowheads (tip + direction).
const FLOWS = [
  { d: "M260 135 H476", delay: 0 }, // rig → tracking (video)
  { d: "M260 395 H476", delay: 0.15 }, // wearable → sync (motion data)
  { d: "M456 135 V340 H476", delay: 0.45 }, // video branch → sync
  { d: "M750 365 H826", delay: 0.9 }, // sync → metrics
];
const AIM = { d: "M615 80 V14 H130 V36", delay: 1.15 }; // tracking → rig, dashed
const HEADS: { x: number; y: number; dir: "r" | "d"; delay: number }[] = [
  { x: 480, y: 135, dir: "r", delay: 0.45 },
  { x: 480, y: 395, dir: "r", delay: 0.6 },
  { x: 480, y: 340, dir: "r", delay: 0.95 },
  { x: 830, y: 365, dir: "r", delay: 1.1 },
  { x: 130, y: 40, dir: "d", delay: 1.9 },
];

const head = (x: number, y: number, dir: "r" | "d") =>
  dir === "r" ? `${x},${y} ${x - 10},${y - 6} ${x - 10},${y + 6}` : `${x},${y} ${x - 6},${y - 10} ${x + 6},${y - 10}`;

type Img = { src: string; w: number; h: number };

// A device: its render on a light studio tile (DESIGN §2 studio-warm, the colour the renders are lit on), text below.
function Device({ x, y, w, h, title, line, img }: { x: number; y: number; w: number; h: number; title: string; line: string; img: Img }) {
  const ih = h - 24;
  const iw = (ih * img.w) / img.h;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className="fill-studio-warm" />
      <image href={img.src} x={x + (w - iw) / 2} y={y + 12} width={iw} height={ih} />
      <text x={x} y={y + h + 34} className="fill-cream font-display" fontSize={26} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x} y={y + h + 58} className="fill-cream-dim font-sans" fontSize={16}>
        {line}
      </text>
    </g>
  );
}

function Box({ x, y, w, h, title, line }: { x: number; y: number; w: number; h: number; title: string; line?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} className="fill-ink-2 stroke-brown" />
      <text x={x + 22} y={y + 42} className="fill-cream font-display" fontSize={24} fontWeight={800}>
        {up(title)}
      </text>
      {line && (
        <text x={x + 22} y={y + 68} className="fill-cream-dim font-sans" fontSize={15}>
          {line}
        </text>
      )}
    </g>
  );
}

// A laptop drawn in the page's tokens: lid with a screen, base with a thumb notch.
function Laptop() {
  return (
    <g>
      <rect x={420} y={30} width={760} height={450} rx={18} className="fill-ink-2 stroke-grey-brown" strokeWidth={1.5} />
      <rect x={440} y={50} width={720} height={410} rx={8} className="fill-ink stroke-brown" />
      <circle cx={800} cy={40} r={3} className="fill-brown" />
      <path d="M396 486 H1204 L1222 506 Q1225 514 1214 514 H386 Q375 514 378 506 Z" className="fill-ink-2 stroke-grey-brown" strokeWidth={1.5} />
      <rect x={750} y={486} width={100} height={6} rx={3} className="fill-brown" />
      <text x={800} y={556} textAnchor="middle" className="fill-cream font-display" fontSize={26} fontWeight={800}>
        {up(s.laptop.title)}
      </text>
      <text x={800} y={580} textAnchor="middle" className="fill-cream-dim font-sans" fontSize={16}>
        {s.laptop.line}
      </text>
    </g>
  );
}

function Label({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text x={x} y={y} className="fill-cream-dim font-mono" fontSize={13} letterSpacing="0.04em">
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
      viewBox={`0 ${TOP} ${W} ${H - TOP}`}
      className="hidden w-full md:block"
      role="img"
      aria-label={`System diagram. The camera rig films the athlete and sends video to the laptop over USB. The IMU wearable sends motion data over Bluetooth Low Energy. On the laptop, a computer vision pipeline tracks the athlete and aims the camera over USB serial, and sync lines up video and IMU data to give the metrics: ${s.metrics.items.join(", ")}.`}
    >
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y={TOP} width={W} height={H - TOP}>
          <path d={AIM.d} pathLength={1} strokeDasharray="1 1" fill="none" stroke="white" strokeWidth={6} style={stroke(AIM.delay)} />
        </mask>
      </defs>

      <Device x={0} y={40} w={260} h={190} {...s.rig} />
      <Device x={0} y={310} w={260} h={170} {...s.wearable} />

      <Laptop />
      <Box x={480} y={80} w={270} h={110} {...s.tracking} />
      <Box x={480} y={300} w={270} h={130} {...s.sync} />
      <Box x={830} y={80} w={290} h={350} title={s.metrics.title} />
      {s.metrics.items.map((m, i) => (
        <g key={m}>
          <line x1={852} x2={1098} y1={150 + i * 56} y2={150 + i * 56} className="stroke-grey-brown" strokeDasharray="1 3" />
          <text x={852} y={186 + i * 56} className="fill-cream font-display" fontSize={20} fontWeight={700}>
            {up(m)}
          </text>
        </g>
      ))}

      {s.links.video.map((row, i, all) => (
        <Label key={row} x={280} y={123 - (all.length - 1 - i) * 17}>{row}</Label>
      ))}
      {s.links.imu.map((row, i, all) => (
        <Label key={row} x={280} y={383 - (all.length - 1 - i) * 17}>{row}</Label>
      ))}
      <Label x={150} y={4}>{s.links.aim}</Label>
      {FLOWS.map((f) => (
        <path key={f.d} d={f.d} pathLength={1} strokeDasharray="1 1" fill="none" className="stroke-cream-dim" strokeWidth={1.5} style={stroke(f.delay)} />
      ))}
      <path d={AIM.d} mask={`url(#${mask})`} fill="none" className="stroke-cream-dim" strokeWidth={1.5} strokeDasharray="5 6" />
      <circle cx={456} cy={135} r={3.5} className="fill-cream-dim" style={fade(0.35)} />
      {HEADS.map((h) => (
        <polygon key={`${h.x}-${h.y}`} points={head(h.x, h.y, h.dir)} className="fill-cream-dim" style={fade(h.delay)} />
      ))}
    </svg>
  );
}

function DeviceCard({ title, line, img }: { title: string; line: string; img: Img }) {
  return (
    <div>
      <div className="flex h-44 items-center justify-center rounded-xl bg-studio-warm p-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- small cut-out on a tile, sized by the tile */}
        <img src={img.src} width={img.w} height={img.h} alt="" className="h-full w-auto" loading="lazy" />
      </div>
      <p className="type-h4 mt-4">{title}</p>
      <p className="type-body2 mt-1 text-cream-dim">{line}</p>
    </div>
  );
}

function Card({ title, line, children }: { title: string; line?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-brown bg-ink-2 p-5">
      <p className="type-h4">{title}</p>
      {line && <p className="type-body2 mt-1 text-cream-dim">{line}</p>}
      {children}
    </div>
  );
}

function Arrow({ children }: { children: string }) {
  return (
    <p className="type-label flex items-center gap-3 py-3 pl-5 text-cream-dim">
      <span aria-hidden>↓</span>
      {children}
    </p>
  );
}

function Mobile() {
  return (
    <div className="md:hidden">
      <div className="grid gap-8">
        <DeviceCard {...s.rig} />
        <DeviceCard {...s.wearable} />
      </div>
      <Arrow>{`${s.links.video.join(" ")} + ${s.links.imu.join(" ")}`}</Arrow>
      <div className="rounded-2xl border border-grey-brown p-3">
        <p className="type-h4 px-2 pt-2">{s.laptop.title}</p>
        <p className="type-body2 px-2 pb-4 text-cream-dim">{s.laptop.line}</p>
        <Card {...s.tracking}>
          <p className="type-label mt-3 text-cream-dim">↺ {s.links.aim}</p>
        </Card>
        <div className="h-3" />
        <Card {...s.sync} />
        <Arrow>Per jump</Arrow>
        <Card title={s.metrics.title}>
          <ul className="mt-3">
            {s.metrics.items.map((m) => (
              <li key={m} className="rule-dotted type-body2 py-2">
                {m}
              </li>
            ))}
          </ul>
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
      {/* Diagram only: extra side margin on desktop so it breathes (Ansh, 2026-12-10). */}
      <div ref={ref} className="mt-14 md:mt-20 md:px-[7vw]">
        <Desktop drawn={seen || reduced} />
        <Mobile />
      </div>
    </section>
  );
}
