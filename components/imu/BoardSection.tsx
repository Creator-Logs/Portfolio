"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecLine } from "@/components/ui/SpecLine";
import { board as b } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §2 The board (imu-jump-wearable.md): light section. The assembled board and its layout, the full schematic
// (tap to open full size, so it reads on a phone), a signal + power diagram, and "why these parts" cards.
// Diagram: data links solid, power links dashed (DESIGN §5 System diagram). Links fade in once on scroll-in.

const up = (t: string) => t.toUpperCase();
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const d = b.diagram;

type Dir = "r" | "l";
const head = (x: number, y: number, dir: Dir) =>
  dir === "r" ? `${x},${y} ${x - 10},${y - 6} ${x - 10},${y + 6}` : `${x},${y} ${x + 10},${y - 6} ${x + 10},${y + 6}`;

// Links in the viewBox: path, dashed (power), arrowheads, label position, fade delay (s).
const LINKS: { d: string; dashed?: boolean; heads: [number, number, Dir][]; label: string; lx: number; ly: number; delay: number }[] = [
  { d: "M260 72 H436", heads: [[440, 72, "r"]], label: d.links.i2c, lx: 278, ly: 60, delay: 0 },
  { d: "M444 116 H264", dashed: true, heads: [[260, 116, "l"]], label: d.links.rail, lx: 278, ly: 138, delay: 0.15 },
  { d: "M760 90 H936", heads: [[940, 90, "r"]], label: d.links.ble, lx: 778, ly: 78, delay: 0.3 },
  { d: "M264 250 H436", dashed: true, heads: [[260, 250, "l"], [440, 250, "r"]], label: d.links.charge, lx: 278, ly: 238, delay: 0.45 },
  { d: "M940 250 H764", dashed: true, heads: [[760, 250, "l"]], label: d.links.usb, lx: 778, ly: 238, delay: 0.6 },
];

function Box({ x, y, w, h, title, line }: { x: number; y: number; w: number; h: number; title: string; line: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} className="fill-ink-2 stroke-brown" />
      <text x={x + 22} y={y + 42} className="fill-cream font-display" fontSize={24} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x + 22} y={y + 68} className="fill-cream-dim font-sans" fontSize={15}>
        {line}
      </text>
    </g>
  );
}

function Diagram({ shown }: { shown: boolean }) {
  const fade = (delay: number): React.CSSProperties => ({ opacity: shown ? 1 : 0, transition: `opacity 0.6s ${EASE} ${delay}s` });
  return (
    <svg
      viewBox="0 0 1200 350"
      className="hidden w-full md:block"
      role="img"
      aria-label={`Signal and power diagram. The BMI088 sends accel and gyro data to the XIAO ESP32-C3 over I2C at 400 kHz and is powered from its 3.3 V rail. The XIAO streams to the laptop over Bluetooth LE 5. A 3.7 V 400 mAh battery charges on the XIAO, from USB-C, which also flashes the firmware.`}
    >
      <Box x={0} y={30} w={260} h={110} {...d.imu} />
      <Box x={440} y={30} w={320} h={270} {...d.mcu} />
      <Box x={940} y={30} w={260} h={110} {...d.laptop} />
      <Box x={0} y={196} w={260} h={104} {...d.battery} />
      <Box x={940} y={196} w={260} h={104} {...d.usb} />

      {LINKS.map((l) => (
        <g key={l.d} style={fade(l.delay)}>
          <path d={l.d} fill="none" className="stroke-cream-dim" strokeWidth={1.5} strokeDasharray={l.dashed ? "5 6" : undefined} />
          {l.heads.map(([x, y, dir]) => (
            <polygon key={`${x}-${dir}`} points={head(x, y, dir)} className="fill-cream-dim" />
          ))}
          <text x={l.lx} y={l.ly} className="fill-cream-dim font-mono" fontSize={13} letterSpacing="0.04em">
            {up(l.label)}
          </text>
        </g>
      ))}

      {/* Legend */}
      <g className="fill-grey-brown font-mono" fontSize={12} letterSpacing="0.04em">
        <line x1={0} x2={36} y1={338} y2={338} className="stroke-cream-dim" strokeWidth={1.5} />
        <text x={46} y={342}>DATA</text>
        <line x1={110} x2={146} y1={338} y2={338} className="stroke-cream-dim" strokeWidth={1.5} strokeDasharray="5 6" />
        <text x={156} y={342}>POWER</text>
      </g>
    </svg>
  );
}

function Card({ title, line, children }: { title: string; line: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-brown bg-ink-2 p-5">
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

// Mobile: the same flow stacked, power paths as notes on the XIAO card.
function MobileDiagram() {
  return (
    <div className="md:hidden">
      <Card {...d.imu} />
      <Arrow>{d.links.i2c}</Arrow>
      <Card {...d.mcu}>
        <ul className="mt-3">
          <li className="rule-dotted type-label py-2 text-cream-dim">→ {d.links.rail} to the BMI088</li>
          <li className="rule-dotted type-label py-2 text-cream-dim">
            ← {d.battery.title} · {d.battery.line} · {d.links.charge}
          </li>
          <li className="rule-dotted type-label py-2 text-cream-dim">
            ← {d.usb.title} · {d.usb.line}
          </li>
        </ul>
      </Card>
      <Arrow>{d.links.ble}</Arrow>
      <Card {...d.laptop} />
    </div>
  );
}

function SubHead({ children }: { children: string }) {
  return <p className="rule-dotted type-label pt-4 text-grey-brown">{children}</p>;
}

export function BoardSection() {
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
    <section
      id="board"
      data-nav-theme="light"
      className="tone-light px-page scroll-mt-16 py-24 md:py-32"
      aria-label="The board"
    >
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="02" eyebrow="The board" lines={["Custom PCB.", "Built by hand."]} accentLast className="md:col-span-8" />
        <div className="md:col-span-6 md:col-start-10 md:self-end">
          <p className="type-body1 max-w-[40ch] text-cream-dim">{b.intro}</p>
          <SpecLine className="mt-5">{b.spec}</SpecLine>
        </div>
      </div>

      {/* Board in its case + layout, both capped to one screen height on desktop so the pair scans in one view.
          The case render is white-backed: multiplied onto a raised tile. */}
      <div className="mt-14 grid gap-8 md:mt-20 md:grid-cols-16 md:gap-x-6">
        <figure className="md:col-span-11">
          <div className="rounded-xl bg-ink-2 p-[3%]">
            <Image
              src={b.case.src}
              alt="Render of the wearable's board, a XIAO ESP32-C3 on the custom PCB with the BMI088, seated in its open case"
              width={b.case.w}
              height={b.case.h}
              sizes="(max-width: 767px) 100vw, 66vw"
              className="mx-auto h-auto w-full mix-blend-multiply md:max-h-[64vh] md:w-auto"
            />
          </div>
          <figcaption className="type-label mt-3 text-grey-brown">{b.case.caption}</figcaption>
        </figure>
        <figure className="md:col-span-5">
          <Image
            src={b.layout.src}
            alt="KiCad PCB layout of the two-layer board: the BMI088 and its I2C pull-ups at the top, the XIAO pads in the middle, the button, LEDs and battery connector at the bottom"
            width={b.layout.w}
            height={b.layout.h}
            sizes="(max-width: 767px) 100vw, 30vw"
            className="mx-auto h-auto w-full rounded-xl md:max-h-[calc(64vh+3.5rem)] md:w-auto"
          />
          <figcaption className="type-label mt-3 text-grey-brown">{b.layout.caption}</figcaption>
        </figure>
      </div>

      {/* Full schematic: a link to the image so it can be read full size on a phone. */}
      <figure className="mt-8 md:mt-10">
        <a href={b.schematic.src} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-brown bg-ink-2">
          <Image
            src={b.schematic.src}
            alt="KiCad schematic: BMI088 on I2C with 4.7k pull-ups to the XIAO ESP32-C3, battery connector to the XIAO's battery pads, a push button, red and green status LEDs, and a 4-pin I2C header"
            width={b.schematic.w}
            height={b.schematic.h}
            sizes="100vw"
            className="h-auto w-full mix-blend-multiply"
          />
        </a>
        <figcaption className="type-label mt-3 text-grey-brown">{b.schematic.caption}</figcaption>
      </figure>

      <div className="mt-20 grid gap-14 md:mt-28">
        <div ref={ref}>
          <SubHead>Signal + power</SubHead>
          <div className="mt-8 md:px-[4vw]">
            <Diagram shown={seen || reduced} />
            <MobileDiagram />
          </div>
        </div>

        <div>
          <SubHead>Why these parts</SubHead>
          <div className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
            {b.parts.map((p) => (
              <div key={p.title} className="rounded-xl border border-brown bg-ink-2 p-6">
                <p className="type-h4">{p.title}</p>
                <SpecLine className="mt-2">{p.spec}</SpecLine>
                <p className="type-body2 mt-4 text-cream-dim">{p.line}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
