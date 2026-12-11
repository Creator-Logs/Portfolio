"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecLine } from "@/components/ui/SpecLine";
import { power as p } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §3 Power (imu-jump-wearable.md): dark section. The rig's 4S pack: exploded / assembled / cutaway renders + shop
// photo in one row, then the power path
// (pack → BMS + fuse → motor drivers → motors, and → buck → Teensy, with the laptop's USB diode-isolated),
// then three spec cards. Same diagram language as §1 / §2; links fade in once on scroll-in.

const up = (t: string) => t.toUpperCase();
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const d = p.diagram;

type Dir = "r" | "u";
const head = (x: number, y: number, dir: Dir) =>
  dir === "r" ? `${x},${y} ${x - 10},${y - 6} ${x - 10},${y + 6}` : `${x},${y} ${x - 6},${y + 10} ${x + 6},${y + 10}`;

const LINKS: { d: string; heads: [number, number, Dir][]; label?: string; lx?: number; ly?: number; delay: number }[] = [
  { d: "M190 235 H246", heads: [[250, 235, "r"]], label: d.links.pack, lx: 196, ly: 223, delay: 0 },
  { d: "M440 235 H480 V85 H506", heads: [[510, 85, "r"]], label: d.links.motor, lx: 404, ly: 73, delay: 0.2 },
  { d: "M480 235 V305 H506", heads: [[510, 305, "r"]], delay: 0.35 },
  { d: "M720 85 H806", heads: [[810, 85, "r"]], label: d.links.phases, lx: 732, ly: 73, delay: 0.5 },
  { d: "M720 305 H806", heads: [[810, 305, "r"]], label: d.links.logic, lx: 732, ly: 293, delay: 0.6 },
  { d: "M720 465 H905 V364", heads: [[905, 360, "u"]], label: d.links.usb, lx: 732, ly: 453, delay: 0.75 },
];

function Box({ x, y, w = 190, h = 110, title, line }: { x: number; y: number; w?: number; h?: number; title: string; line: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} className="fill-ink-2 stroke-brown" />
      <text x={x + 20} y={y + 44} className="fill-cream font-display" fontSize={20} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x + 20} y={y + 70} className="fill-cream-dim font-sans" fontSize={15}>
        {line}
      </text>
    </g>
  );
}

function Diagram({ shown }: { shown: boolean }) {
  const fade = (delay: number): React.CSSProperties => ({ opacity: shown ? 1 : 0, transition: `opacity 0.6s ${EASE} ${delay}s` });
  return (
    <svg
      viewBox="0 0 1000 520"
      className="hidden w-full md:block"
      role="img"
      aria-label="Power path. The 4S pack at 14.8 volts goes through the BMS and a 5 amp fuse. From there it supplies the two SimpleFOC Mini motor drivers, which drive the pan and tilt gimbal motors, and a buck converter that feeds the Teensy 4.1 through a diode. The laptop's USB also powers the Teensy through a diode, so the pack can't back-feed the laptop."
    >
      <Box x={0} y={180} {...d.pack} />
      <Box x={250} y={180} {...d.protect} />
      <Box x={510} y={30} w={210} {...d.drivers} />
      <Box x={810} y={30} {...d.motors} />
      <Box x={510} y={250} w={210} {...d.buck} />
      <Box x={810} y={250} {...d.teensy} />
      <Box x={510} y={410} w={210} {...d.laptop} />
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
      <circle cx={480} cy={235} r={3.5} className="fill-cream-dim" style={fade(0.2)} />
    </svg>
  );
}

function Card({ title, line, children }: { title: string; line: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-brown bg-ink-2 p-4">
      <p className="type-h4">{title}</p>
      <p className="type-body2 mt-1 text-cream-dim">{line}</p>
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
      <Card {...d.teensy}>
        <p className="type-label mt-3 text-cream-dim">
          ← {d.laptop.title} · {d.links.usb}
        </p>
      </Card>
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
          <SpecLine className="mt-5">{p.spec}</SpecLine>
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

      <div className="mt-16 grid gap-4 md:mt-24 md:grid-cols-3 md:gap-6">
        {p.cards.map((c) => (
          <div key={c.title} className="rounded-xl border border-brown bg-ink-2 p-6">
            <p className="type-h4">{c.title}</p>
            <SpecLine className="mt-2">{c.spec}</SpecLine>
            <p className="type-body2 mt-4 text-cream-dim">{c.line}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
