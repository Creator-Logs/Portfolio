"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { power as p } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §3 Power (imu-jump-wearable.md): dark section. The rig's 4S pack: exploded / assembled / cutaway renders + shop
// photo in one row, then the power path
// (pack → BMS + fuse → motor drivers → motors, and → buck converter → Teensy),
// then the power path. Key facts are a spec table in the header. Same diagram language as §1 / §2; links fade in once on scroll-in.

const up = (t: string) => t.toUpperCase();
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const d = p.diagram;

type Dir = "r" | "u";
const head = (x: number, y: number, dir: Dir) =>
  dir === "r" ? `${x},${y} ${x - 10},${y - 6} ${x - 10},${y + 6}` : `${x},${y} ${x - 6},${y + 10} ${x + 6},${y + 10}`;

const LINKS: { d: string; heads: [number, number, Dir][]; label?: string; lx?: number; ly?: number; delay: number }[] = [
  { d: "M170 195 H246", heads: [[250, 195, "r"]], label: d.links.pack, lx: 180, ly: 183, delay: 0 },
  { d: "M420 195 H460 V65 H506", heads: [[510, 65, "r"]], label: d.links.motor, lx: 352, ly: 53, delay: 0.2 },
  { d: "M460 195 V325 H506", heads: [[510, 325, "r"]], delay: 0.35 },
  { d: "M710 65 H796", heads: [[800, 65, "r"]], label: d.links.phases, lx: 722, ly: 53, delay: 0.5 },
  { d: "M710 325 H796", heads: [[800, 325, "r"]], label: d.links.logic, lx: 722, ly: 313, delay: 0.6 },
];

type Img = { src: string; w: number; h: number };

// A part: its render on a studio tile (dark parts need a light ground, as in §1 / §2), name and line below.
function Part({ x, y, w, h = 130, title, line, img }: { x: number; y: number; w: number; h?: number; title: string; line: string; img: Img }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className="fill-studio-warm" />
      <image href={img.src} x={x + 16} y={y + 14} width={w - 32} height={h - 28} preserveAspectRatio="xMidYMid meet" />
      <text x={x} y={y + h + 30} className="fill-cream font-display" fontSize={21} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x} y={y + h + 53} className="fill-cream-dim font-sans" fontSize={15}>
        {line}
      </text>
    </g>
  );
}

function Diagram({ shown }: { shown: boolean }) {
  const fade = (delay: number): React.CSSProperties => ({ opacity: shown ? 1 : 0, transition: `opacity 0.6s ${EASE} ${delay}s` });
  return (
    <svg
      viewBox="0 0 1000 460"
      className="hidden w-full md:block"
      role="img"
      aria-label="Power path. The 4S pack at 14.8 volts goes through the BMS and a 5 amp fuse. From there it supplies the two SimpleFOC Mini motor drivers, which drive the pan and tilt gimbal motors, and a buck converter that feeds the Teensy 4.1 through a diode."
    >
      <Part x={0} y={130} w={170} {...d.pack} />
      <Part x={250} y={130} w={170} {...d.protect} />
      <Part x={510} y={0} w={200} {...d.drivers} />
      <Part x={800} y={0} w={200} {...d.motors} />
      <Part x={510} y={260} w={200} {...d.buck} />
      <Part x={800} y={260} w={200} {...d.teensy} />
      {LINKS.map((l) => (
        <g key={l.d} style={fade(l.delay)}>
          <path d={l.d} fill="none" className="stroke-cream-dim" strokeWidth={1.5} />
          {l.heads.map(([x, y, dir]) => (
            <polygon key={`${x}-${y}`} points={head(x, y, dir)} className="fill-cream-dim" />
          ))}
          {l.label && (
            <text x={l.lx} y={l.ly} className="fill-cream-dim font-mono" fontSize={13} letterSpacing="0.04em">
              {up(l.label)}
            </text>
          )}
        </g>
      ))}
      <circle cx={460} cy={195} r={3.5} className="fill-cream-dim" style={fade(0.2)} />
    </svg>
  );
}

function Thumb({ img }: { img: Img }) {
  return (
    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-studio-warm p-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- small part render sized by its tile */}
      <img src={img.src} width={img.w} height={img.h} alt="" className="max-h-full w-auto" loading="lazy" />
    </div>
  );
}

function Card({ title, line, img, children }: { title: string; line: string; img?: Img; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-brown bg-ink-2 p-4">
      <div className="flex items-center gap-4">
        {img && <Thumb img={img} />}
        <div>
          <p className="type-h4">{title}</p>
          <p className="type-body2 mt-1 text-cream-dim">{line}</p>
        </div>
      </div>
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

function MobileDiagram() {
  return (
    <div className="md:hidden">
      <Card {...d.pack} />
      <Arrow>{d.links.pack}</Arrow>
      <Card {...d.protect} />
      <Arrow>{d.links.motor}</Arrow>
      <Card {...d.drivers}>
        <p className="type-label mt-3 text-cream-dim">
          → {d.links.phases} · {d.motors.title} ({d.motors.line})
        </p>
      </Card>
      <div className="h-3" />
      <Card {...d.buck}>
        <p className="type-label mt-3 text-cream-dim">
          → {d.links.logic} · {d.teensy.title}
        </p>
      </Card>
      <div className="h-3" />
      <Card {...d.teensy} />
    </div>
  );
}

export function PowerSection() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  return (
    <section id="power" className="px-page scroll-mt-16 py-24 md:py-32" aria-label="Power">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="03" eyebrow="Power" lines={["Custom battery pack.", "10 hours per charge."]} accentLast className="md:col-span-8" />
        <div className="md:col-span-6 md:col-start-10 md:self-end">
          <p className="type-body1 max-w-[40ch] text-cream-dim">{p.intro}</p>
          {/* Spec table (DESIGN §5): mono label, value, dotted rule per row. */}
          <dl className="mt-8">
            {p.specs.map((r) => (
              <div key={r.label} className="rule-dotted grid grid-cols-[8.5rem_1fr] gap-4 py-3 max-md:grid-cols-[6.5rem_1fr]">
                <dt className="type-label pt-[0.2em] text-grey-brown">{r.label}</dt>
                <dd className="type-body2 text-cream">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Pack renders on studio tiles (dark parts need a light ground) + the shop photo, one compact row. */}
      <div className="mt-14 grid grid-cols-2 gap-4 md:mt-20 md:grid-cols-4 md:gap-6">
        {p.views.map((v) => (
          <figure key={v.src}>
            <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-studio-warm p-6">
              <Image src={v.src} alt={v.alt} width={v.w} height={v.h} sizes="(max-width: 767px) 45vw, 22vw" className="h-full w-auto object-contain" />
            </div>
            <figcaption className="type-label mt-3 text-grey-brown">{v.caption}</figcaption>
          </figure>
        ))}
        <figure>
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl">
            <Image src={p.photo.src} alt="The rig's battery pack: four 18650 cells taped together with the BMS and leads on top" fill sizes="(max-width: 767px) 45vw, 22vw" className="object-cover" />
          </div>
          <figcaption className="type-label mt-3 text-grey-brown">{p.photo.caption}</figcaption>
        </figure>
      </div>

      <div ref={ref} className="mt-16 md:mt-24">
        <p className="rule-dotted type-label pt-4 text-grey-brown">Power path</p>
        <div className="mt-8 md:px-[7vw]">
          <Diagram shown={seen || reduced} />
          <MobileDiagram />
        </div>
      </div>

    </section>
  );
}
