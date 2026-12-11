import Image from "next/image";
import { PillButton } from "@/components/ui/PillButton";
import { site } from "@/content/site";
import { HeroRenders } from "@/components/landing/HeroRenders";
import { ScrollCue } from "@/components/ui/ScrollCue";
import { Showcase } from "@/components/landing/Showcase";
import { SelectedWorks } from "@/components/landing/SelectedWorks";

export default function Home() {
  return (
    <main>
      <section id="intro" data-nav-theme="light" className="tone-light relative min-h-svh overflow-hidden">
        {/* Soft warm shade behind the name (DESIGN.md §2). */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(55% 50% at 50% 50%, rgba(214,207,197,0.5) 0%, transparent 70%)" }}
        />
        {/* The name sits behind the parts (Ansh): parts float over it and stay clickable. */}
        <div className="pointer-events-none relative z-10 flex min-h-svh items-center justify-center px-4 md:pb-[16svh]">
          <h1 className="type-h1 text-center text-name-mid" style={{ fontSize: "var(--h1-center)" }}>
            <span className="block">Ansh</span>
            <span className="block">Gupta</span>
          </h1>
        </div>
        <HeroRenders className="absolute inset-0 z-20" />
        <div className="px-page absolute inset-x-0 bottom-6 z-30 md:bottom-8">
          <div className="glass flex max-w-md items-center gap-4 rounded-xl bg-ink/60 p-4 max-md:mx-auto">
            <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg border border-brown md:w-20">
              <Image
                src="/ansh-gupta.webp"
                alt={`${site.name} smiling on a boat at Lake Como`}
                fill
                priority
                sizes="80px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="type-label text-orange">{site.location}</p>
              <p className="type-body2 mt-2 text-cream-dim">{site.intro}</p>
            </div>
          </div>
        </div>
        <ScrollCue className="absolute bottom-8 right-[var(--pad-x)] z-30 hidden md:flex" />
      </section>

      <Showcase />

      <SelectedWorks />


      <section id="contact" className="px-page flex min-h-[80svh] flex-col justify-center gap-10 py-24" aria-labelledby="contact-heading">
        <p className="type-label text-grey-brown">Contact</p>
        <h2 id="contact-heading" className="type-h1">
          <span className="block">Got an idea?</span>
          <span className="block text-orange">Let&apos;s build it.</span>
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <PillButton href={`mailto:${site.email}`} variant="cream">Email me</PillButton>
          <PillButton href={site.links.linkedin} variant="ink" target="_blank" rel="noreferrer">
            LinkedIn ↗
          </PillButton>
          <PillButton href={site.links.github} variant="ink" target="_blank" rel="noreferrer">
            GitHub ↗
          </PillButton>
        </div>
        <p className="type-label text-grey-brown">{site.email}</p>
      </section>
    </main>
  );
}
