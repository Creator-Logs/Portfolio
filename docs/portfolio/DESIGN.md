# Design System — "Warm Graphite"

> **Palette changed 2026-12-10 (Ansh):** the site is now warm graphite: a slightly warm near-black ground,
> slightly warm off-white type, **no accent colour**, never pure black or white. See §2. Older text in these docs
> (and 3D_GUIDE) that says "orange" means the accent slot, which now renders off-white.

Direction: **Oryzo's cinematic darkness** (one beautifully lit object per scene, huge uppercase type,
off-white on near-black, no accent colour) **+ Badge Factory's maker-bench structure** (cutting mat, numbered build
chapters, mono spec lines, parts you can pick up, assembly on scroll).

The story the design tells: *an engineer's bench at night.* Things start as CAD wireframes and resolve into real,
rendered objects — Ansh designs it, machines it, and codes it.

---

## 1. Reference breakdown (what we studied, what we borrow)

### oryzo.ai (by Lusion — Astro + three.js r178, AgX tone mapping, clearcoat/sheen/transmission, bloom, GSAP)
| Section | What happens | Borrow? |
|---|---|---|
| Intro | Olive-green screen, orange CAD construction lines + dashed circles **draw themselves** as you scroll, then the cork coaster resolves into a photoreal render on a green cutting mat, desk props around it (pencils, paperclips, eraser, box cutter), shallow depth of field | **Yes** — blueprint → render intro on the hero |
| Hero | Gigantic `ORYZO` wordmark top-left (cream), small caps tagline, glass-blur card bottom-left ("DESIGNED BY LUSION…"), corner video PIP with PLAY, "scroll to continue" cue bottom-centre | **Yes** — wordmark scale, PIP card, scroll cue |
| "Isn't just a coaster" | Background goes to warm near-black; the coaster is **pinned centre** and rotates/flips on scroll with a warm rim light; heading left (uppercase, 2 lines), paragraph right that **fades in line-by-line**; tiny footnote bottom-right with dotted rule | **Yes** — core pattern for the pinned showcase and project pages |
| Wearable | Horizontal strip of photos, centred card with a fake chat input + orange SEND pill | Maybe (card style only) |
| Features | Full-bleed scenes (thermal-camera palette shot, macro texture), left column: round icon, small caps title, short paragraph, giant feature title bottom-left | **Yes** — feature/chapter layout |
| Reviews | Rows separated by dotted rules, stars + `[5/5]` in mono, quote with orange highlighted phrase, image right, 3D object floating in the background | **Yes** — dotted row list (use for experience timeline) |
| Capabilities | Large rounded image cards with huge serif-less headlines over photography | Maybe (project cards) |
| Footer | Big CTA, socials, legal | Simplify |

### hervestudio badge-factory (vanilla three.js + cannon-es, STLLoader/GLB, RoomEnvironment, ACES 0.85, PCF shadows, GTAO + FXAA, adaptive pixel ratio)
| Section | What happens | Borrow? |
|---|---|---|
| Hero | Lavender gradient, small caps eyebrow "A LITTLE BADGE. A LOT INSIDE.", huge heavy display title with a 3D smiley button embedded **inline in the headline**, subtitle, white pill CTA "LET'S BUILD IT" | **Yes** — 3D object living inside the headline; pill CTA |
| Everything on the bench | Every part laid out on a **green cutting mat** in 3D; tap a part for a spec sheet; rearrange the mat (physics); "tidy up" link; dark pill "BILL OF MATERIALS" | **Yes** — hero trinkets on a mat, the "bench / skills" section |
| 10 chapters | Scroll assembles the badge piece by piece. Left: `03 / THE FACE OF IT` mono eyebrow, huge title (2–3 lines, second line in accent colour), body, bold instruction, mono caps spec line (`MEDIUM ENCLOSURE · 66 × 134 × 16 MM`), checklists, warning callouts. Right: the 3D assembly. Bottom bar: chapter name + progress line + `08 / 10`. Right edge: dot navigation | **Yes** — the project-page chapter system |
| Finale | Assembled object, "Made of parts. **Full of life.**", "EXPLORE IN 3D" black pill, "Got an idea?" + yellow pill | **Yes** — project page ending + next project |
| Render-settings panel | dat.GUI to tweak lights/materials, copy JSON | Dev-only: build a `?debug` leva panel for tuning |

---

## 2. Colour

Tokens live in the Tailwind v4 `@theme` block in `app/globals.css` (so `bg-ink`, `text-cream`… work and the values
are CSS vars). There is no `tailwind.config` file. WebGL colours are not CSS: 3D code that needs a page colour
hard-codes the hex (`GlowBackdrop` defaults, `three/rim.ts`, `steering/FeaScene.tsx`), so change those with the tokens.

**Site palette: Warm Graphite** (Ansh, 2026-12-10). Token names are kept from the old Dark Workshop palette so
components didn't change; the values are new.

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#151311` | Page background: near-black with a slight warm cast. Never pure black |
| `--ink-2` | `#1E1B18` | Raised surfaces, cards |
| `--brown` | `#312D29` | Borders, secondary button outlines (name is legacy: it's a warm dark grey) |
| `--grey-brown` | `#8F8A83` | Muted text, labels, dotted rules |
| `--cream` | `#F2EFEA` | Primary text, light (filled) buttons: slightly warm off-white. Never pure white |
| `--cream-dim` | `#CCC7BF` | Secondary text |
| `--orange` | `#F2EFEA` | **Accent slot, intentionally the same off-white: there is no accent colour.** "Highlighted" words are just full-strength text |
| `--orange-glow` | `rgba(242,239,234,.18)` | Hover halos |
| `--olive` | `#445231` | Legacy (old cutting mat); unused on current pages |
| `--olive-2` | `#5D6C49` | Legacy |
| `--studio-1` | `#D9D9D9` | Light studio pages (printer hero) |
| `--studio-2` | `#CBCBCB` | Light studio secondary (printer Core-XY section) |
| `--studio-3` | `#F5F5F7` | Light studio bg (printer specs / CAD) |
| `--studio-ink` | `#1D1D1F` | Text on light studio |
| `--studio-muted` | `#86868B` / `#BFBFBF` | Labels on light studio |
| `--studio-warm` | `#E6E0D7` | Warm light sweep behind the Cycles product renders (Selected Works tiles); renders are lit on the same colour |
| Printer v1 palette | `#1B1B1B` `#2F2E2B` `#3D3C3A` `#BFBFBF` `#8D8D8D` `#F8F8F8` `#DC5000` | **Printer page only** (preserved v1 values, used as arbitrary Tailwind colours in `components/printer/`; its orange is pinned as `#DC5000` so the palette change doesn't touch it) |

Rules:
- **No accent colour.** Black and white only (warm-tinted). Emphasis comes from weight, size and contrast
  (full-strength `cream` vs `cream-dim` / `grey-brown`), not hue.
- **Never pure `#000` / `#fff`.** Keep the slight warm cast; Ansh rejected a cool cast and a strictly neutral grey.
  Don't drift back to brown either (the old `#100904` read brown).
- Anything **filled** with the accent/light colour (`bg-orange`, `bg-cream`, the `orange` and `cream` pills, active
  toggles) uses **dark text** (`text-ink`), or the label disappears.
- Data-viz that needs to tell two things apart uses brightness (cream vs grey-brown), e.g. waterjet holes vs outline.
  Real-world colour coding that must match a source (Ansys tag colours) may keep its own colours.
- Large surfaces are ink (or studio grey on the printer page); colour comes from the **models' materials** and
  photography.
- Text contrast ≥ 4.5:1 (cream on ink passes easily; grey-brown only for labels).
- Rejected on 2026-12-10, don't revisit: a light off-white "paper" theme (read like Anthropic's palette), a blue
  accent, a cool-grey ground.

**Light sections** (Ansh, 2026-12-10). Pages alternate light and dark section by section; the landing goes
hero **light** → showcase **dark** → selected works **light** → contact + footer **dark**. A light section is the
same palette inverted: add `tone-light` (re-points the tokens for that section, `globals.css`) and
`data-nav-theme="light"` (nav turns dark over it, and its hover dims to grey-brown instead of the off-white accent).

| Light-section token value | Hex |
|---|---|
| ground (`--ink`) | `#F2EFEA` |
| raised (`--ink-2`) | `#E8E4DD` |
| borders (`--brown`) | `#D7D1C8` |
| muted text (`--grey-brown`) | `#6E6860` |
| text + accent slot (`--cream`, `--orange`) | `#151311` |
| secondary text (`--cream-dim`) | `#3D3833` |

The centred hero name uses `--name-mid` `#7A746C`: a mid warm grey with ~3.9:1 contrast against both the light
ground and the black part renders floating behind it (Ansh asked for more contrast; still no hue).

Only sections **without 3D** can be light: the shared WebGL canvas sits behind the page and an opaque light section
would cover it. 3D sections stay dark (their backdrop glow is drawn in WebGL against `--ink`).

Background warmth: soft warm-grey radial glow behind hero objects (`GlowBackdrop` in 3D, a CSS radial gradient in
the landing hero), fading into `--ink`.

## 3. Typography

| Role | Font | Style |
|---|---|---|
| Display | **Cabinet Grotesk** (Fontshare, self-hosted woff2 500/700/800/900 in `public/fonts/`, `--font-cabinet`) — chosen by Ansh 2026-10-22. Headings use 800, wordmark 800. (Clash Grotesk TTF stays in `public/fonts/` only for the printer page port.) | uppercase, tracking `-0.02em`, line-height 0.9–0.95 |
| Body | **Inter** (`next/font/google`) | 1.35 line-height, max 60ch |
| Mono / labels | **DM Mono** 400 (Google Fonts) | uppercase, tracking `+0.04em`, small sizes |

Fluid scale (Oryzo's method; implemented as `--u`, `--h1…--label` vars and `type-h1…type-label` utilities in `globals.css`): `--u = min(100vw / 1800, 100vh / 820)` on desktop, `--u = 100vw / 343` on mobile.

| Token | Desktop | Mobile |
|---|---|---|
| `--h1` (wordmark/hero) | 164u | 96u (scaled to mobile u) |
| `--h1-hero` (landing wordmark only) | = `--h1` | 60u (keeps the name off the hero models) |
| `--h2` (section/chapter title) | 68u | 38u |
| `--h3` | 45u | 26u |
| `--h4` | 32u | 16u |
| `--body1` | 24u | 18u |
| `--body2` | 18u | 16u |
| `--label` (mono) | 13u | 11u |

Emphasis pattern (from Badge Factory): second line of a chapter title in `--orange` ("Made of parts. **Full of life.**").
Inline highlight in body (from Oryzo reviews): key phrase coloured orange, not bold.

## 4. Layout & grid

- 16 columns desktop / 6 tablet / 4 mobile. Side padding `3.125vw` desktop, `16px` mobile. Gutter ≈ 24/90 of a column.
- Max content width: none for full-bleed scenes; 1440px for text-heavy blocks.
- **Dotted hairline rules** (`border-top: 1px dotted var(--grey-brown)`) separate rows/list items — signature detail of both references.
- Chapter layout (project pages): text in columns 1–6, 3D/media in 8–16. Mobile: media on top, text below, never side-by-side.
- Sections are generally `min-height: 100svh`; pinned scenes use ScrollTrigger pin with 150–300% scroll length.

## 5. Components

| Component | Spec |
|---|---|
| **Nav** | Fixed, transparent. Left: wordmark (display, ~22px, cream). Right: mono caps links (`WORK · ABOUT · CONTACT`), active link gets a dotted underline. Turns studio-ink while a section marked `data-nav-theme="light"` is under it (Nav probes on scroll); cream everywhere else. Mobile: `MENU / CLOSE` toggle → full-screen ink overlay. |
| **Chapter eyebrow** | `01 / THE FOUNDATION` — DM Mono, label size, `--grey-brown`, number in cream. |
| **Chapter title** | Display, `--h2`, 2–3 lines, last line orange optional. |
| **Spec line** | DM Mono caps with `·` separators: `CARBON PLATE · 20-PLY · WATERJET-CUT`. |
| **Pill button** | Fully rounded, mono caps, 14px; variants `orange` (cream text), `cream` (ink text), `ink` (cream text, brown border). Hover: slight scale 1.03 + glow. |
| **Scroll cue** | Circle with chevron + `SCROLL TO CONTINUE` mono, bottom-centre, fades out after first scroll. |
| **Video PIP** | Rounded 12px card, bottom-right, orange 1px border, thumbnail + `PLAY`; click expands to modal. Use for project reels. |
| **Glass card** | `backdrop-filter: blur(14px)`, `rgba(255,237,215,.06)` bg, 1px `rgba(255,237,215,.12)` border. |
| **Part popover** | On clicking a 3D part: small card with part name (display h4), mono spec line, 1–2 sentence note. Placed in the page's text column next to the part list, **not** over the model (a glass card over the live canvas hazes it — 3D_GUIDE §7b rule 26); the part is marked by its orange label + rim highlight. (Steering wheel, 2026-10-22.) |
| **Progress counter** | Bottom bar: chapter name left, thin orange progress line, `03 / 10` right (mono). Right-edge dot nav on desktop. |
| **Tool chips** | Rounded-xl square tiles with a tool logo (preserves the printer hero's "Tools Used" pattern). On dark pages: `--ink-2` bg, brown border. |
| **Spec table** (`imu/PowerSection`, 2026-12-10) | Datasheet rows instead of cards or bullets: `dl`, each row a dotted rule, mono `type-label` grey-brown label in a fixed left column (~8.5rem), value in `type-body2` cream. Sits under a section's intro in the header's right column. |
| **Stat** | Huge number (display) + mono label below: `65` / `MERCHANT SIGN-UPS`. |
| **Loop video** (`ui/LoopVideo`, added 2026-10-22 for the steering wheel) | Inline shop footage: muted, looping, `playsInline`, **MP4 (H.264) source first**, then WebM (iOS may pick WebM and fail to decode it); poster = the loop's first frame; plays only while on screen. If autoplay is refused (Low Power Mode) or reduced motion is on, a small Play pill shows and a tap plays it. Rounded 12px like photos, mono caption below. Not a PIP (that's for reels). |
| **Figure** (`ui/Figure`) | Photo or loop with a mono caption below (`type-label`, grey-brown) — rounded 12px, never text over the image. |
| **System diagram** (`imu/SystemDiagram`, 2026-12-10) | Block diagrams in SVG: blocks are `ink-2` cards with a `brown` 1px border and 12px radius, display-font title, Inter line, mono spec; a grouping container (e.g. the laptop) is a dotted grey-brown outline with a mono label. Arrows 1.5px `cream-dim` with small filled heads; data links solid, control/return links dashed. In a signal + power diagram (`imu/BoardSection`), power links are dashed and a small DATA / POWER legend sits under it; each part is its own Cycles render from the CAD (`scripts/renders/render_part.py`) on a `studio-warm` tile. Link labels are mono grey-brown above the arrow. Arrows draw in once on scroll-in (dash offset, `ease-out-expo`), static under reduced motion. Mobile gets a stacked HTML version instead of a shrunken SVG. Keep overview diagrams to the flow: a name and one plain line per block, no part numbers or specs (Ansh, 2026-12-10). Real devices are shown as their renders on `studio-warm` tiles; a computer is drawn in SVG (lid, screen, base) with the software blocks on its screen, never a stock photo. |
| **Next project** (`project/NextProject`) | Page ending: dotted rule, mono `NEXT PROJECT`, display h2 title (links to the project), its spec line, orange pill. |

## 6. Motion

- **Easing:** `power3.out` for reveals, `expo.inOut` for camera moves, `none` (scrubbed) for scroll-linked rotation.
  CSS fallback: `cubic-bezier(.16,1,.3,1)`.
- **Durations:** UI 200–300ms; text reveals 600–900ms, staggered 60–80ms per line; camera moves 1.2–1.6s.
- **Text reveal:** split into lines; each line goes from `opacity .15` → `1` as it enters (Oryzo's paragraph fade-in
  is scrubbed with scroll, not timed).
- **Pinned object scene:** object centred, rotates 0→~200° across the pin while the light rig stays fixed so the
  rim highlight sweeps across the surface (that sweep is what makes Oryzo feel expensive).
- **Blueprint → render:** edges drawn with `EdgesGeometry` + animated dash offset in orange on olive, then a
  dissolve/clip-plane wipe reveals the shaded mesh; background crossfades olive → ink. (See 3D_GUIDE §6.)
- **Assembly on scroll:** parts start exploded/offset along named axes, tween to assembled positions per chapter.
- **Hover on 3D:** cursor changes to a small orange ring; hovered object lifts 2–4% and gets an orange fresnel rim.
- **Reduced motion:** disable Lenis + pins; show posters; reveals become simple fades; no auto-rotate.

## 7. Imagery & 3D look

- Objects lit like product photography: dark seamless background, warm key, cool-ish rim, deep soft shadows.
- Show real materials honestly (FDM layer lines, carbon weave, anodised aluminium) — see 3D_GUIDE material presets.
- Photography (shop/prototype photos): slightly warm grade, lifted blacks to match `--ink`, rounded 12px corners.
- Light-studio exception: the **3D printer page** keeps its light grey studio look (it's preserved). Other project
  pages may use a light studio chapter for CAD/drawings if Ansh wants — but default is dark.

## 8. Voice & copy

- Confident, specific, numbers-first. "Minimum FoS ≈ 3 at 180 lbf axial and 600 lbf-in torque." beats "robust design".
- Short headline beats, Oryzo-style: big claim left, explanation right.
- A little playful in microcopy (scroll cues, hover labels, "tidy up the bench") — but **no fake satire**, all facts real.
- First person ("I designed…") in body copy; headlines can be impersonal.
- **No hedging on Ansh's figures** (Ansh, 2026-12-10): no "estimated" / "not measured" qualifiers on the page; derivations go in code comments and the page doc.
- **No em dashes (—) in any copy** (Ansh, 2026-10-22): use a full stop, comma, colon or parentheses instead.
  Applies to body text, captions, labels, alt/aria text and page titles (titles use ` · `). En dashes stay in
  date ranges (`Aug 2025 – Apr 2026`).

## 9. Responsive

- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1440`.
- Mobile: hero trinkets reduce in count (≤ 5) and physics simplifies (tap to bounce instead of drag); pinned scenes
  shorten to ~120% scroll; chapters stack.
- Never horizontal scroll at 375px.
