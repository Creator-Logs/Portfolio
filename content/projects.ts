// Single source of truth for projects (docs/portfolio/ARCHITECTURE.md "Content model").
// Facts come from Ansh_Gupta_Engineering_Resume_.pdf — never invent metrics.
// `poster` / `trinket` are filled in as each model and poster is produced (landing Phase 3, project sessions).

export type ProjectSlug =
  | "steering-wheel"
  | "3d-printer"
  | "athletic-load-management";

export type Tool = { name: string; logo?: string };

export type Project = {
  slug: ProjectSlug;
  order: number;
  title: string;
  subtitle: string;
  category: "mechanical" | "electronics" | "software";
  period: string;
  tools: Tool[];
  specLine: string;
  poster?: string;
  trinket?: string;
  status?: "in-progress";
};

const list: Project[] = [
  {
    slug: "steering-wheel",
    order: 1,
    title: "Steering Wheel",
    subtitle: "Formula SAE Electric · Illini Electric Motorsports",
    category: "mechanical",
    period: "Aug 2025 – Apr 2026",
    tools: [{ name: "PTC Creo", logo: "/logos/Creo.svg" }, { name: "Ansys", logo: "/logos/Ansys.svg" }],
    specLine: "Carbon-fiber baseplate · SLS enclosure · Min FoS 3.7",
    poster: "/project_media/landing/renders/steering-wheel.webp", // same transparent render as the hero
  },
  {
    slug: "3d-printer",
    order: 2,
    title: "3D Printer",
    subtitle: "A Core-XY 3D printer built from scratch",
    category: "mechanical",
    period: "Summer 2025",
    tools: [{ name: "Fusion 360", logo: "/logos/Fusion360.svg" }, { name: "Blender", logo: "/logos/Blender.svg" }],
    specLine: "Core-XY · 200 × 185 × 160 mm · Fusion 360",
    poster: "/project_media/landing/renders/3d-printer.webp",
  },
  {
    slug: "athletic-load-management",
    order: 3,
    title: "Athletic Load Management System",
    subtitle: "Waist-mounted wearable + AI camera to manage load in high-impact sports",
    category: "electronics",
    period: "Jan 2026 – Present",
    tools: [{ name: "KiCad" }, { name: "PyTorch" }, { name: "Fusion 360", logo: "/logos/Fusion360.svg" }],
    specLine: "Custom PCB · Bluetooth LE · AI camera rig",
    poster: "/project_media/landing/renders/jump-load.webp",
  },
];

export const projects = [...list].sort((a, b) => a.order - b.order);

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
