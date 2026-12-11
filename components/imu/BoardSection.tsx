"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecLine } from "@/components/ui/SpecLine";
import { board as b } from "@/content/imu-wearable";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// §2 The board (imu-jump-wearable.md): light section. Schematic + layout side by side at one height (tap the
// schematic for full size), the board render under them, a signal + power diagram with part renders, and
// "why these parts" cards. Diagram: data links solid, power links dashed (DESIGN §5). Links fade in on scroll-in.

const up = (t: string) => t.toUpperCase();
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const d = b.diagram;
type Img = { src: string; w: number; h: number; blend?: boolean };
const blendStyle = (img: Img): React.CSSProperties | undefined => (img.blend ? { mixBlendMode: "multiply" } : undefined);

type Dir = "r" | "l";
const head = (x: number, y: number, dir: Dir) =>
  dir === "r" ? `${x},${y} ${x - 10},${y - 6} ${x - 10},${y + 6}` : `${x},${y} ${x + 10},${y - 6} ${x + 10},${y + 6}`;

// Links in the viewBox: path, dashed (power), arrowheads, label position, fade delay (s).
const LINKS: { d: string; dashed?: boolean; heads: [number, number, Dir][]; label: string; lx: number; ly: number; delay: number }[] = [
  { d: "M240 55 H436", heads: [[440, 55, "r"]], label: d.links.i2c, lx: 258, ly: 43, delay: 0 },
  { d: "M444 100 H244", dashed: true, heads: [[240, 100, "l"]], label: d.links.rail, lx: 258, ly: 122, delay: 0.15 },
  { d: "M760 75 H956", heads: [[960, 75, "r"]], label: d.links.ble, lx: 778, ly: 63, delay: 0.3 },
  { d: "M244 345 H436", dashed: true, heads: [[240, 345, "l"], [440, 345, "r"]], label: d.links.charge, lx: 258, ly: 333, delay: 0.45 },
  { d: "M960 345 H764", dashed: true, heads: [[760, 345, "l"]], label: d.links.usb, lx: 778, ly: 333, delay: 0.6 },
];

// A part: its render on a studio tile (the colour the renders sit on in §1), name and line below.
function Part({ x, y, w, h, title, line, img }: { x: number; y: number; w: number; h: number; title: string; line: string; img?: Img }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className="fill-studio-warm" />
      {img && <image href={img.src} x={x + 22} y={y + 18} width={w - 44} height={h - 36} preserveAspectRatio="xMidYMid meet" style={blendStyle(img)} />}
      <text x={x} y={y + h + 32} className="fill-cream font-display" fontSize={24} fontWeight={800}>
        {up(title)}
      </text>
      <text x={x} y={y + h + 56} className="fill-cream-dim font-sans" fontSize={15}>
        {line}
      </text>
    </g>
  );
}

// The laptop is drawn (DESIGN §5: a computer is never a photo), on the same tile as the parts.
function LaptopTile({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={240} height={150} rx={12} className="fill-studio-warm" />
      <rect x={x + 52} y={y + 26} width={136} height={86} rx={6} className="fill-ink-2 stroke-grey-brown" strokeWidth={1.5} />
      <rect x={x + 60} y={y + 34} width={120} height={70} rx={3} className="fill-cream" opacity={0.85} />
      <path d={`M${x + 38} ${y + 114} H${x + 202} L${x + 210} ${y + 124} H${x + 30} Z`} className="fill-ink-2 stroke-grey-brown" strokeWidth={1.5} />
      <text x={x} y={y + 182} className="fill-cream font-display" fontSize={24} fontWeight={800}>
        {up(d.laptop.title)}
      </text>
      <text x={x} y={y + 206} className="fill-cream-dim font-sans" fontSize={15}>
        {d.laptop.line}
      </text>
    </g>
  );
}

function Diagram({ shown }: { shown: boolean }) {
  const fade = (delay: number): React.CSSProperties => ({ opacity: shown ? 1 : 0, transition: `opacity 0.6s ${EASE} ${delay}s` });
  return (
    <svg
      viewBox="0 0 1200 500"
      className="hidden w-full md:block"
      role="img"
      aria-label="Signal and power diagram. The BMI088 sends accel and gyro data to the XIAO ESP32-C3 over I2C at 400 kHz and is powered from its 3.3 V rail. The XIAO streams to the laptop over Bluetooth LE 5. A 3.7 V 400 mAh battery charges on the XIAO, from USB-C, which also flashes the firmware."
    >
      <Part x={0} y={0} w={240} h={150} {...d.imu} />
      <Part x={440} y={40} w={320} h={320} {...d.mcu} />
      <LaptopTile x={960} y={0} />
      <Part x={0} y={270} w={240} h={150} {...d.battery} />
      <Part x={960} y={270} w={240} h={150} {...d.usb} />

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

      <g className="fill-grey-brown font-mono" fontSize={12} letterSpacing="0.04em">
        <line x1={440} x2={476} y1={482} y2={482} className="stroke-cream-dim" strokeWidth={1.5} />
        <text x={486} y={486}>DATA</text>
        <line x1={550} x2={586} y1={482} y2={482} className="stroke-cream-dim" strokeWidth={1.5} strokeDasharray="5 6" />
        <text x={596} y={486}>POWER</text>
      </g>
    </svg>
  );
}

function Thumb({ img }: { img: Img }) {
  return (
    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-studio-warm p-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- small part render sized by its tile */}
      <img src={img.src} width={img.w} height={img.h} alt="" className="max-h-full w-auto" style={blendStyle(img)} loading="lazy" />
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

  // Column widths proportional to each image's aspect ratio, so the two sit at exactly one height.
  const cols = `${b.schematic.w / b.schematic.h}fr ${b.layout.w / b.layout.h}fr`;

  return (
    <section id="board" data-nav-theme="light" className="tone-light px-page scroll-mt-16 py-24 md:py-32" aria-label="The board">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="02" eyebrow="The board" lines={["Custom PCB.", "Built by hand."]} accentLast className="md:col-span-8" />
        <div className="md:col-span-6 md:col-start-10 md:self-end">
          <p className="type-body1 max-w-[40ch] text-cream-dim">{b.intro}</p>
          <SpecLine className="mt-5">{b.spec}</SpecLine>
        </div>
      </div>

      {/* Schematic + layout side by side (stacked on phones), board render below. */}
      <div className="mt-14 grid gap-6 md:mt-20 md:[grid-template-columns:var(--cols)]" style={{ "--cols": cols } as React.CSSProperties}>
        <figure>
          <a href={b.schematic.src} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-brown bg-ink-2">
            <Image
              src={b.schematic.src}
              alt="KiCad schematic: BMI088 on I2C with 4.7k pull-ups to the XIAO ESP32-C3, battery connector to the XIAO's battery pads, a push button, red and green status LEDs, and a 4-pin I2C header"
              width={b.schematic.w}
              height={b.schematic.h}
              sizes="(max-width: 767px) 100vw, 75vw"
              className="h-auto w-full mix-blend-multiply"
            />
          </a>
          <figcaption className="type-label mt-3 text-grey-brown">{b.schematic.caption}</figcaption>
        </figure>
        <figure className="max-md:mx-auto max-md:w-3/5">
          <Image
            src={b.layout.src}
            alt="KiCad PCB layout of the two-layer board: the BMI088 and its I2C pull-ups at the top, the XIAO pads in the middle, the button, LEDs and battery connector at the bottom"
            width={b.layout.w}
            height={b.layout.h}
            sizes="(max-width: 767px) 60vw, 25vw"
            className="h-auto w-full rounded-xl"
          />
          <figcaption className="type-label mt-3 text-grey-brown">{b.layout.caption}</figcaption>
        </figure>
      </div>

      {/* White-backed render multiplied onto the ground (as in the hero), so it has no visible edge. */}
      <figure className="mx-auto mt-10 md:mt-14 md:w-[68%]">
        <Image
          src={b.render.src}
          alt="Render of the wearable: the open case showing the XIAO ESP32-C3 on the custom PCB with the BMI088, button and battery connector, next to the closed case"
          width={b.render.w}
          height={b.render.h}
          sizes="(max-width: 767px) 100vw, 68vw"
          className="h-auto w-full mix-blend-multiply"
        />
        <figcaption className="type-label mt-3 text-center text-grey-brown">{b.render.caption}</figcaption>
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
              <div key={p.title} className="rounded-xl border border-brown bg-ink-2 p-4">
                <div className="flex h-36 items-center justify-center rounded-lg bg-studio-warm p-5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- part render sized by its tile */}
                  <img src={p.img.src} width={p.img.w} height={p.img.h} alt={`Render of the ${p.title}`} className="max-h-full w-auto" style={blendStyle(p.img)} loading="lazy" />
                </div>
                <div className="px-2 pt-5 pb-2">
                  <p className="type-h4">{p.title}</p>
                  <SpecLine className="mt-2">{p.spec}</SpecLine>
                  <p className="type-body2 mt-4 text-cream-dim">{p.line}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
