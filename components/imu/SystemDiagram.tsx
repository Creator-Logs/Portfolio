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

// Layout in the 1200 × 690 viewBox. The laptop photo is 748 × 582; its screen's safe area (inside the bezel and the
// slight perspective) spans x 6.4-69% and y 5.7-54.1% of it, i.e. x 442-949, y 86-391 here: the tracking, sync and
// metrics blocks sit inside that.
const LAP = { x: 390, y: 50, w: 810, h: 630 };
const GRADE = "brightness(0.8) sepia(0.12)"; // DESIGN §7: photos get a slightly warm grade; the bare silver glared

// Arrow paths with draw delays (s) and arrowheads (tip + direction).
const FLOWS = [
  { d: "M280 115 H444", delay: 0 }, // rig → tracking (video)
  { d: "M280 365 H444", delay: 0.15 }, // wearable → sync (BLE)
  { d: "M436 115 V300 H444", delay: 0.45 }, // video branch → sync
  { d: "M688 300 H700", delay: 0.9 }, // sync → metrics
];
const HEADS: { x: number; y: number; dir: "r" | "d"; delay: number }[] = [
  { x: 448, y: 115, dir: "r", delay: 0.45 },
  { x: 448, y: 365, dir: "r", delay: 0.6 },
  { x: 448, y: 300, dir: "r", delay: 0.95 },
  { x: 704, y: 300, dir: "r", delay: 1.1 },
  { x: 140, y: 40, dir: "d", delay: 1.9 },
];
const RETURN = { d: "M568 92 V22 H140 V32", delay: 1.15 }; // tracking → rig (setpoints), dashed

function head(x: number, y: number, dir: "r" | "d") {
  return dir === "r" ? `${x},${y} ${x - 9},${y - 5} ${x - 9},${y + 5}` : `${x},${y} ${x - 5},${y - 9} ${x + 5},${y - 9}`;
}

type Img = { src: string; w: number; h: number };

// A device: its render on a light studio tile (DESIGN §2 studio-warm, the colour the renders are lit on), text below.
function Device({ x, y, w, h, title, line, spec, img }: { x: number; y: number; w: number; h: number; title: string; line: string; spec: string; img: Img }) {
  const pad = 12;
  const ih = h - pad * 2;
  const iw = (ih * img.w) / img.h;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className="fill-studio-warm" />
      <image href={img.src} x={x + (w - iw) / 2} y={y + pad} width={iw} height={ih} />
      <text x={x} y={y + h + 32} className="fill-cream font-display" fontSize={24} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x} y={y + h + 56} className="fill-cream-dim font-sans" fontSize={15}>
        {line}
      </text>
      <text x={x} y={y + h + 78} className="fill-grey-brown font-mono" fontSize={12} letterSpacing="0.04em">
        {up(spec)}
      </text>
    </g>
  );
}

// A block on the laptop screen: same card as elsewhere, compact type (the screen is small).
function ScreenBox({ x, y, w, h, title, line, spec }: { x: number; y: number; w: number; h: number; title: string; line: string; spec?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} className="fill-ink-2 stroke-brown" strokeWidth={1} />
      <text x={x + 16} y={y + 32} className="fill-cream font-display" fontSize={19} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x + 16} y={y + 52} className="fill-cream-dim font-sans" fontSize={12.5}>
        {line}
      </text>
      {spec && (
        <text x={x + 16} y={y + h - 14} className="fill-grey-brown font-mono" fontSize={10.5} letterSpacing="0.04em">
          {up(spec)}
        </text>
      )}
    </g>
  );
}

function Rows({ x, y, w, rows, gap, big }: { x: number; y: number; w: number; rows: string[]; gap: number; big?: boolean }) {
  const t = big ? gap * 0.66 : 20; // text baseline below each rule
  return (
    <g>
      {rows.map((r, i) => (
        <g key={r}>
          <line x1={x} x2={x + w} y1={y + i * gap} y2={y + i * gap} className="stroke-grey-brown" strokeDasharray="1 3" />
          {big ? (
            <>
              <text x={x} y={y + i * gap + t} className="fill-cream font-display" fontSize={16} fontWeight={700}>
                {up(r)}
              </text>
              <text x={x + w} y={y + i * gap + t} textAnchor="end" className="fill-grey-brown font-mono" fontSize={10.5}>
                {String(i + 1).padStart(2, "0")}
              </text>
            </>
          ) : (
            <text x={x} y={y + i * gap + t} className="fill-cream-dim font-mono" fontSize={10.5} letterSpacing="0.04em">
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

  const line = (d: string, style: React.CSSProperties, extra?: React.SVGProps<SVGPathElement>) => (
    <g key={d}>
      {/* ink underlay so the line still reads where it crosses the laptop's silver bezel */}
      <path d={d} pathLength={1} strokeDasharray="1 1" fill="none" className="stroke-ink" strokeWidth={4.5} style={style} {...extra} />
      <path d={d} pathLength={1} strokeDasharray="1 1" fill="none" className="stroke-cream-dim" strokeWidth={1.5} style={style} {...extra} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 1200 690"
      className="hidden w-full md:block"
      role="img"
      aria-label={`System diagram. The camera rig sends video over USB to the laptop, where subject tracking sends setpoints back to the rig over USB serial. The IMU wearable streams over BLE at 400 Hz. On the laptop, sync puts video and IMU on one timeline, then the IMU metrics are computed: ${s.metrics.items.join(", ")}.`}
    >
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="690">
          <path d={RETURN.d} pathLength={1} strokeDasharray="1 1" fill="none" stroke="white" strokeWidth={8} style={stroke(RETURN.delay)} />
        </mask>
      </defs>

      {/* inputs */}
      <Device x={0} y={40} w={280} h={150} {...s.rig} />
      <Device x={0} y={290} w={280} h={150} {...s.wearable} />

      {/* laptop, with the processing on its screen */}
      <image href={s.laptop.src} x={LAP.x} y={LAP.y} width={LAP.w} height={LAP.h} style={{ filter: GRADE }} />
      <ScreenBox x={448} y={92} w={240} h={100} {...s.tracking} />
      <ScreenBox x={448} y={206} w={240} h={180} title={s.sync.title} line={s.sync.line} />
      <Rows x={464} y={274} w={208} rows={s.sync.steps} gap={34} />
      <ScreenBox x={704} y={92} w={240} h={294} title={s.metrics.title} line={s.metrics.line} />
      <Rows x={720} y={160} w={208} rows={s.metrics.items} gap={44} big />

      {/* links */}
      {s.links.video.map((row, i) => (
        <Label key={row} x={292} y={86 + i * 16}>{row}</Label>
      ))}
      {s.links.imu.map((row, i) => (
        <Label key={row} x={292} y={336 + i * 16}>{row}</Label>
      ))}
      <Label x={160} y={14}>{s.links.setpoints}</Label>
      {FLOWS.map((f) => line(f.d, stroke(f.delay)))}
      <g mask={`url(#${mask})`}>
        <path d={RETURN.d} fill="none" className="stroke-ink" strokeWidth={4.5} />
        <path d={RETURN.d} fill="none" className="stroke-cream-dim" strokeWidth={1.5} strokeDasharray="5 6" />
      </g>
      <circle cx={436} cy={115} r={3.5} className="fill-cream-dim" style={fade(0.35)} />
      {HEADS.map((h) => (
        <polygon key={`${h.x}-${h.y}`} points={head(h.x, h.y, h.dir)} className="fill-cream-dim stroke-ink" strokeWidth={1} style={fade(h.delay)} />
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

function DeviceCard({ title, line, spec, img }: { title: string; line: string; spec: string; img: Img }) {
  return (
    <div>
      <div className="flex h-44 items-center justify-center rounded-xl bg-studio-warm p-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- small cut-out on a tile, sized by the tile */}
        <img src={img.src} width={img.w} height={img.h} alt="" className="h-full w-auto" loading="lazy" />
      </div>
      <p className="type-h4 mt-4">{title}</p>
      <p className="type-body2 mt-1 text-cream-dim">{line}</p>
      <p className="type-label mt-2 text-grey-brown">{spec}</p>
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
      <div className="grid gap-8">
        <DeviceCard {...s.rig} />
        <DeviceCard {...s.wearable} />
      </div>
      <Link rows={[`Rig: ${s.links.video.join(" · ")}`, `Wearable: ${s.links.imu.join(" · ")}`]} />
      <div className="rounded-2xl border border-dotted border-grey-brown p-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- small photo, sized by its box */}
        <img src={s.laptop.src} width={s.laptop.w} height={s.laptop.h} alt="Laptop" className="mx-auto h-28 w-auto" style={{ filter: GRADE }} loading="lazy" />
        <p className="type-label px-2 pt-3 pb-3 text-grey-brown">On the laptop</p>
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
