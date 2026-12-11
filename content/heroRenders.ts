// Floating part renders in the landing hero (replaced the 3D cutting mat, 2026-12-10). They float *in front of* the
// centred name (Ansh), one per corner-ish position; each links to its project.
// To add a render: `scripts/renders/hero.sh <slug>` (Blender, transparent, Ansh's softbox look; config in
// scripts/renders/hero/<slug>.json), or drop a transparent WebP in public/project_media/landing/renders/.
import type { ProjectSlug } from "./projects";

export type HeroRender = {
  id: string;
  slug: ProjectSlug;
  label: string;
  /** transparent-background render */
  src: string;
  /** intrinsic pixel size of `src` (keeps the aspect, no layout shift) */
  w: number;
  h: number;
  /** position + width classes inside the hero (mobile first, md: desktop). All three are about
   *  the same apparent size (Ansh: "as big as the jump load image"; matched by image area, not width). The parts float in front of the
   *  name (Ansh); the name is mid grey so it still reads around the black parts. */
  place: string;
};

export const heroRenders: HeroRender[] = [
  {
    id: "wheel",
    slug: "steering-wheel",
    label: "Steering wheel",
    src: "/project_media/landing/renders/steering-wheel.webp", // scripts/renders/hero.sh steering-wheel
    w: 893,
    h: 994,
    place: "left-[1%] top-[12%] w-[46%] md:left-[10%] md:top-[10%] md:w-[25%]",
  },
  {
    id: "printer",
    slug: "3d-printer",
    label: "Core-XY 3D printer",
    src: "/project_media/landing/renders/3d-printer.webp", // scripts/renders/hero.sh 3d-printer
    w: 897,
    h: 1000,
    place: "right-[5%] top-[11%] w-[42%] md:right-[12%] md:top-[8%] md:w-[22%]",
  },
  {
    id: "load",
    slug: "athletic-load-management",
    label: "Jump load monitoring",
    src: "/project_media/landing/renders/jump-load.webp", // Ansh's render 3: scripts/renders/key_white.py
    w: 1000,
    h: 735,
    place: "right-[4%] bottom-[17%] w-[62%] md:left-1/2 md:-translate-x-1/2 md:bottom-[6%] md:w-[30%]",
  },
];
