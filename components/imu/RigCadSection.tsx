import Image from "next/image";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecTable } from "@/components/ui/SpecTable";
import { rigCad as c } from "@/content/imu-wearable";

// §4 CAD (imu-jump-wearable.md), camera rig only: light section. Header with the spec table, then Ansh's
// exploded + assembled render (white-backed, multiplied onto the ground) with numbered callouts and the matching part list beside it.
const num = (i: number) => String(i + 1);

export function RigCadSection() {
  return (
    <section id="cad" data-nav-theme="light" className="tone-light px-page scroll-mt-16 py-24 md:py-32" aria-label="CAD: camera rig">
      <div className="grid gap-6 md:grid-cols-16 md:gap-x-6">
        <ChapterHeader number="04" eyebrow="CAD · Camera rig" lines={["Pan-tilt rig.", "Printed in CF-PC."]} accentLast className="md:col-span-8" />
        <div className="md:col-span-6 md:col-start-10 md:self-end">
          <p className="type-body1 max-w-[40ch] text-cream-dim">{c.intro}</p>
          <SpecTable rows={c.specs} className="mt-8" />
        </div>
      </div>

      <div className="mt-14 grid items-center gap-10 md:mt-20 md:grid-cols-16 md:gap-x-6">
        <figure className="md:col-span-10">
          <div className="relative">
            <Image src={c.render.src} alt={c.render.alt} width={c.render.w} height={c.render.h} sizes="(max-width: 767px) 100vw, 66vw" className="h-auto w-full mix-blend-multiply" />
            {c.parts.map((p, i) => (
              <span
                key={p.name}
                aria-hidden
                className="type-label absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-cream text-ink shadow-[0_0_0_3px_var(--color-ink)] max-md:size-6 md:size-8"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              >
                {num(i)}
              </span>
            ))}
          </div>
          <figcaption className="type-label mt-3 text-grey-brown">{c.render.caption}</figcaption>
        </figure>

        <ol className="md:col-span-5 md:col-start-12" aria-label="Parts">
          {c.parts.map((p, i) => (
            <li key={p.name} className="rule-dotted grid grid-cols-[2.5rem_1fr] items-baseline gap-2 py-3">
              <span className="type-label text-grey-brown">{num(i).padStart(2, "0")}</span>
              <span>
                <span className="type-body1 block text-cream">{p.name}</span>
                <span className="type-label text-grey-brown">{p.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
