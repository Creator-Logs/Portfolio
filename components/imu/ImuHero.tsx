import Image from "next/image";
import Link from "next/link";
import { ScrollCue } from "@/components/ui/ScrollCue";
import { SpecLine } from "@/components/ui/SpecLine";
import { ToolChips } from "@/components/ui/ToolChips";
import { getProject } from "@/content/projects";
import { hero } from "@/content/imu-wearable";

// §0 Hero (imu-jump-wearable.md): full-screen light section, Ansh's white-background render filling it.
// The render is multiplied onto the warm off-white ground, so its pure white becomes the page's off-white
// (DESIGN §2: never #fff) while the black parts stay black, and the image edge is invisible: the file is cropped
// to the objects and placed freely on what reads as one white scene: desktop right of the text (absolute), mobile
// in the flow under the text so it never covers it.
const project = getProject("athletic-load-management")!;

export function ImuHero() {
  return (
    <section
      id="intro"
      data-nav-theme="light"
      className="tone-light relative isolate flex min-h-svh flex-col overflow-hidden md:block md:h-svh md:min-h-[600px]"
      aria-labelledby="imu-title"
    >
      <div className="relative order-last mx-[4%] mb-8 aspect-[1180/810] md:absolute md:top-[12%] md:right-[3%] md:bottom-[17%] md:mx-0 md:mb-0 md:aspect-auto md:w-[60%]">
        <Image
          src={hero.image.src}
          alt={hero.image.alt}
          fill
          priority
          sizes="(min-width: 768px) 60vw, 92vw"
          className="object-contain mix-blend-multiply"
        />
      </div>

      <div className="px-page relative z-10 flex flex-col gap-6 pt-20 pb-6 md:h-full md:justify-between md:pb-8 md:pt-24">
        <div className="md:max-w-[34%]">
          <Link href="/#work" className="type-label text-grey-brown hover:text-cream">
            ← Work
          </Link>
          <p className="type-label mt-6 text-grey-brown">
            <span className="text-cream">{String(project.order).padStart(2, "0")}</span> / {hero.eyebrow}
          </p>
          <h1 id="imu-title" className="type-h2 mt-3">
            {hero.title}
          </h1>
          <span aria-hidden className="mt-6 block h-px w-16 bg-cream" />
          <p className="type-body1 mt-6 max-w-[30ch] text-cream-dim">{hero.subtitle}</p>
        </div>

        <div className="flex items-end justify-between gap-6">
          <div>
            <SpecLine>{`${project.period} · ${hero.role}`}</SpecLine>
            <p className="type-label mt-5 text-grey-brown">Tools used</p>
            <ToolChips tools={project.tools} className="mt-2" />
          </div>
          <ScrollCue className="absolute bottom-8 left-1/2 -translate-x-1/2 max-md:hidden" />
        </div>
      </div>
    </section>
  );
}
