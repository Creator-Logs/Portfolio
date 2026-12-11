# Project: IMU Jump Wearable + Tracking Camera Rig

> Route: `/projects/athletic-load-management` (kept the existing slug so the landing links resolve; 2026-12-10) · Order: **03** · 2026
> Plan agreed with Ansh on 2026-12-10 (replaces the earlier 3D-first spec).
> **Build one section per Claude session.** Each session: read this file, run that section's STEP 0
> (ask Ansh its questions, wait for answers), build, then write the answers back here and tick the section off.

---

## Purpose and audience

- Ansh screen-shares this page in hiring calls (first use: a hardware internship call on 2026-12-11) and talks
  over it. It has to **scan visually**: photos, CAD, diagrams, one real data plot. Few paragraphs.
- **Focus: hardcore engineering and the technical side.** No business, market, pricing or injury-statistics content
  from the deck.
- **Not company-branded.** It must work for any hardware, wearables or robotics conversation.
- No project name: the hero title is "Waist-mounted wearable + AI camera" (Ansh, 2026-12-10). Don't use "Impulse" or
  "Volatyc" unless Ansh says so.

## Sources

| Source | Where | Use for |
|---|---|---|
| Codebase | `C:\Users\anshg\Desktop\volatyc` | Firmware, protocols, hardware notes, recorded data |
| `docs/HARDWARE.md` | volatyc repo | Wearable parts, pin map, mounting frame, enclosure requirements; rig parts, power, operating limits |
| `docs/PROTOCOLS.md` | volatyc repo | BLE packet format, status counters, sensor config |
| `docs/JUMP_DETECTION.md` | volatyc repo | Candidate rules, take-off / landing / height method and its scores |
| `firmware/wearable/` | volatyc repo | Pipeline: `i2c_bus` → `bmi088` → `orientation` → `imu_stream` → `ble_service`; config in `src/config.h` |
| `firmware/pan_tilt_arm/` | volatyc repo | Teensy 4.1 rig firmware (FOC, watchdogs, faults) |
| `apps/main/sessions/<id>/` | volatyc repo | Recorded sessions: `video.mp4`, `imu.csv`, `imu_packets.csv`, `events.jsonl`, `meta.json` (link counters) |
| `apps/labelled_data/<id>/` | volatyc repo | `imu.npz` + `labels.json` with take-off / peak / landing markers |
| `video/jump_explainer/out`, `video/jump_story/out` | volatyc repo | Existing rendered motion graphics (mp4 / gif / stills) |
| Slide deck | Google Slides id `14h7OmAPOhiCPUMqr6-0BHpetylHTAoG3r0EEhL9Jwy4` | Schematic / PCB layout / assembled board images, rig and battery-pack CAD (exploded, assembled, cutaway) |

## Facts verified from the codebase (2026-12-10)

Use these exactly; anything else needs Ansh's confirmation.

- **Wearable board:** custom PCB carrying a **Seeed XIAO ESP32C3** module (RISC-V, BLE 5) + **Bosch BMI088** IMU.
  Describe it as "custom PCB built around a XIAO ESP32-C3 module", never as a bare-chip ESP32-C3 design.
- **IMU bus:** I2C at 400 kHz (SDA GPIO6, SCL GPIO7). Accel 0x19, gyro 0x69.
- **Sensor config (current firmware):** accel **±24 g at 400 Hz** (volleyball landings saturate ±6 g), gyro
  **±2000 °/s at 1 kHz**. The resume says 500 Hz (older wearable): confirm which to show.
- **On-device orientation:** Mahony filter in the body frame, learns gyro bias and |g| while still, quaternion sent with
  every sample.
- **Mounting:** back waistband over the sacrum, always. Body frame +X forward, +Y left, +Z up.
- **BLE link:** MTU 247, 7.5-15 ms connection interval, 4 s supervision timeout. **10 samples per packet = 217 bytes**
  (`seq:u16, t0_us:u32, n:u8` + 21 bytes per sample), **40 packets/s**, ~8.4 kB/s. A packet that doesn't fit the MTU is
  dropped and counted, never truncated. Status characteristic every 1 s: packets sent / dropped, samples missed,
  bus errors, die temperature, learned bias.
- **Measured link health** (`meta.json` status, 11 sessions on firmware `dd554b9e`, 2026-11-29 to 2026-12-04; counters
  are since power-on, not per session): **0-3 packets dropped per power-on; longest run 254,606 packets (~106 min) with 0
  dropped.** About **0.15% of samples missed on the device side** in every run (cause unknown, ask).
- **IMU-to-video sync:** fixed 20 ms IMU offset measured with a tap test (`imu_offset_s` in `meta.json`).
- **Firmware testing:** each lib has native unit tests (`pio test -e native`), protocol has golden-byte tests on both
  firmware and host side. BMI088 config is verified by read-back.
- **Jump height (repo method, `modules/jumps/flight.py`):** h = g·T²/8. On 53 hand-marked jumps (7 sessions, older
  wearable): all 53 found, 44 within 30 ms, **median flight-time error 14 ms**, **median height error 0.9 in**. The resume's
  0.95 F1 / 2.5 cm / 200+ jumps / 6 athletes come from earlier work not in this repo: confirm the source before using.
- **Camera rig:** Teensy 4.1, 2× CubeMars GL35 gimbal motors with 14-bit encoders, 2× SimpleFOC Mini v1.1, DJI Osmo
  Action 5. **4S Li-ion pack (4 × 18650, 14.8 V nominal, 16.8 V full)**, 5 A blade fuse, buck regulator through a diode to
  the Teensy VIN. FOC loop ~43 kHz, PWM 25 kHz. Verified tracking: pan at 200 °/s ≤0.35° error, tilt at 120-200 °/s
  ≤0.47° error (camera mounted). Pan cables run through the 6 mm hollow shaft (no slip ring, ±175° window).
- **Wearable battery:** listed as TBD in the repo. Get specs from Ansh.

## Page rules

- Anchors per section (`id`). ~~Section index + number keys~~: built, then removed by Ansh on 2026-12-10. Don't re-add.
- Photos, CAD, SVG diagrams first. Max ~2 short lines of body text per block.
- Plain hyphens, **no em dashes**, no hype words. Ansh built every part himself (answered 2026-12-10), so first
  person is fine throughout.
- No invented numbers. If something wasn't measured, say so.
- Tokens and components from `DESIGN.md` only (Warm Graphite, no accent). Diagrams drawn in SVG with the same tokens.
- Out of scope: big headline-number row, v1 vs v2 comparison, business / market / pricing, a "next steps" section.

---

## Sections

### 0 · Hero ☑ (built 2026-12-10)
- Descriptive title (no product name), one-line subtitle, `TOOLS USED` chips, spec line.
- One strong visual: photo of the wearable and the rig together, or one of them, or a render.
- **No big numbers. No v1/v2.**
- STEP 0 questions:
  - [x] Title and subtitle wording? Answer: "Waist-mounted wearable + AI camera to manage load in high-impact sports".
        Built as title "Waist-mounted wearable + AI camera" + subtitle "To manage load in high-impact sports."
  - [x] Hero visual (which photo / render)? Answer: the white-background rig + wearable render ("render 3", source in
        `assets-src/athletic-load-management/hero-render.png`), full screen. Light section; the render is multiplied
        onto the off-white ground (no pure white), cropped to the objects, right of the text on desktop, under it on mobile.
  - [x] What did Ansh personally own? Answer: everything. Spec line: "Jan 2026 – Present · Hardware · Firmware · Software".
  - [ ] Athlete faces / gym video OK to show, or only Ansh? Answer: not needed for the hero (render); ask in §7.
  - [x] Tools list for the chips? Answer: KiCad, PyTorch, Fusion 360.
  - [x] Public GitHub link or keep private? Answer: private, no link.
  - [x] Period? Answer: Jan 2026 – Present.
  - [x] Landing card: updated to match (subtitle = the hero sentence, period, tools, spec line
        "Custom PCB · Bluetooth LE · AI camera rig"; the old "500 Hz · 1D CNN · 2.5 cm" is gone).
- Ansh (2026-12-10, after review): no rule between title and subtitle, no role line; all hero text in one group
  (back link, eyebrow, title, subtitle, period, tool chips), vertically centred, nothing at the bottom but the scroll cue.
- Built: `components/imu/ImuHero.tsx`, copy in `content/imu-wearable.ts` (`hero`) + `content/projects.ts`.

### 1 · System at a glance ☑ (built 2026-12-10)
- SVG block diagram. Two data sources: **Camera (video)** and **IMU wearable (BLE)**, both pointing at the **Laptop**.
- Inside the laptop: **Sync** (video aligned to IMU data) → **IMU metrics**: jump height, jump count, jump type, landing
  impact, etc.
- One short line under each block.
- STEP 0 questions:
  - [x] Final list of metrics to name (height, count, type, landing impact, flight time, others)? Answer: show all five
        (jump count, jump height, flight time, jump type, landing impact) as part of the system, no "in progress" marking,
        even though the repo only computes count / flight time / height today (HAR classifier for type is "stage 2, not
        built"). Ansh's call, 2026-12-10.
  - [x] Show the camera's pan-tilt control loop (laptop → rig) as a return arrow, or keep it to the two inputs? Answer:
        show it. Dashed arrow from Subject tracking (YOLOX + BoT-SORT + RTMPose) back to the rig, "tracking setpoints ·
        USB serial".
  - [x] Camera link? Answer: the Osmo is connected to the laptop over USB as a webcam (for now).
  - [x] Section index + number keys: built, then removed by Ansh (2026-12-10).
  - [x] Placeholder title until §0: "IMU Wearable + Tracking Camera Rig" is OK.
- Built: `components/imu/SystemDiagram.tsx`, copy in `content/imu-wearable.ts`. After Ansh's review (2026-12-10):
  **flow only, no part numbers / specs / protocol details** in this diagram (those belong in later sections).
  Camera rig and wearable are real images (cut from `landing/renders/jump-load.webp`; the closed black box is the
  wearable) on light tiles; the laptop is **drawn in SVG** (no photo) with Tracking, Sync and Metrics on its screen.
  Links: Video, Motion data, and a dashed "Aims the camera" arrow from Tracking back to the rig.

### 2 · The board ☑ (built 2026-12-10, revised after Ansh's review)
- Light section. Schematic + layout side by side at one height (schematic links to the full-size image), Ansh's
  board render ("render 2": open case + closed case) under them, compact; signal + power diagram with part renders
  (data solid, power dashed); three "why these parts" cards, each with its part render.
- Battery image: a product photo of the same 3.7 V 400 mAh LiPo pouch, URL from Ansh (robu.in), multiplied onto its tile.
- Other part images are Cycles renders of single parts from Ansh's CAD (`scripts/renders/render_part.py` on
  `assets-src/trinkets/raw/imu.glb`): XIAO, BMI088, USB-C. The laptop stays drawn in SVG.
- STEP 0 questions:
  - [x] KiCad schematic / layout / 3D images available, or pull from the slides? Answer: three images matching the
        slides (schematic, layout, board in its case); then Ansh swapped the case render for "render 2". Raw in `assets-src/athletic-load-management/board-*.png`,
        web copies `public/project_media/athletic-load-management/board-*.webp` (layout: KiCad crosshair row removed).
  - [x] Board dimensions, layer count, anything hand-soldered (0402 / LGA)? Answer: 2-layer board, everything
        hand-soldered, the BMI088 reflowed in a reflow oven. Dimensions not given (left off the spec line).
  - [x] Why each part was chosen (in Ansh's words)? Answer: XIAO ESP32-C3: high processing from the ESP32 chip, built-in
        BLE and battery charging, very small profile, so the best dev board for quick prototyping. BMI088: high accel
        and gyro range for high-impact detections like jumps.
  - [x] Battery / charging circuit on the board? Answer: no separate circuit; the XIAO's own battery charger. Battery
        **400 mAh** (3.7 V per the schematic).
  - [x] Sample rate? Answer: use the firmware: accel 400 Hz (±24 g), gyro 1 kHz (±2000 °/s). Also answers §5's 400 vs 500 Hz.
- Battery life: Ansh asked for it from the current draw. Shown plainly as **"8 h battery life"** (Ansh: don't label it
  an estimate or "not measured" on the page). Derivation, kept here only:
  the firmware has no power saving (CPU at default 160 MHz, BLE interval 7.5-15 ms, 40 notifications/s), so
  ESP32-C3 + radio ≈ 40 mA, BMI088 ≈ 5 mA (gyro normal mode), LEDs off → ≈ 45 mA; 400 mAh ÷ 45 mA ≈ 8.9 h, ~8 h
  usable. §3b (wearable battery) can reuse or drop this.
- Built: `components/imu/BoardSection.tsx`, copy in `content/imu-wearable.ts` (`board`).

### 3 · Power ☑ (built 2026-12-10)
- Dark section. Camera rig battery pack only: one row of four tiles (exploded, assembled, cutaway renders on
  studio tiles + the shop photo), then a power-path diagram (4S pack → BMS +
  5 A fuse → 2× SimpleFOC Mini → pan / tilt motors, and → buck converter → diode → Teensy 4.1; laptop removed
  from the diagram by Ansh, 2026-12-10),
  then the power path. Key facts are a spec table under the intro (Ansh, 2026-12-10: cards, then bullets, rejected).
- Power-path blocks carry images (Ansh, 2026-12-10): pack = deck's assembled render, BMS + fuse = deck's cutaway,
  SimpleFOC Mini / GL35 / Pololu D24V22Fx buck / Teensy 4.1 = Cycles renders of their STEP files from Ansh's Downloads
  (copied to `assets-src/athletic-load-management/*.step`; `render_part.py` with `PART_STYLE` board-dark /
  anodized / board-green, since those STEPs carry no colours).
- **3b (wearable battery) dropped** (Ansh, 2026-12-10): §2 already covers the 400 mAh cell, XIAO charging and 8 h.
- STEP 0 questions:
  - [x] Rig pack: cells, capacity, BMS? Answer: 18650s, 3000 mAh per cell, 4S1P → 14.8 V nominal, 16.8 V full,
        44.4 Wh. BMS with overvoltage, undervoltage and short-circuit protection, plus balancing.
  - [x] Battery life? Answer: "calculate it from the codebase". Shown plainly as **10 h** (4 W while tracking).
        Derivation (kept here and in `content/imu-wearable.ts`, not on the page): motors ~110 mA measured in an
        open-loop spin (volatyc HARDWARE.md), taken for both axes all the time at 14.8 V ≈ 3.3 W; Teensy 4.1 ~0.5 W +
        2 encoders ~0.1 W through an ~85% buck ≈ 0.7 W; total ≈ 4.0 W; 44.4 Wh / 4.0 W ≈ 11 h, ~95% usable → 10 h.
        The camera isn't on this pack (own battery / laptop USB). `arm.csv` logs angles only, no current.
  - [x] Pack housing? Answer: 3D printed, slides onto the tripod.
  - [x] Pack images? Answer: shop photo (`assets-src/athletic-load-management/rig-pack-photo.jpeg`, web
        `rig-pack-photo.webp`) + the deck's "Custom battery" slide renders, pulled from the public deck's PPTX
        export (`/export/pptx`, ppt/media image24 exploded, image20 assembled, image22 cutaway) →
        `rig-pack-{exploded,assembled,cutaway}.webp`. The slide says "up to 12 hours"; the page uses the calculated 10 h.
- Built: `components/imu/PowerSection.tsx`, copy in `content/imu-wearable.ts` (`power`).

**Order changed (Ansh, 2026-12-10): CAD (camera rig) is now section 03 and Power 04 on the page.** Headings
below keep their original plan numbers.

### 4 · CAD ◐ (4b camera rig built 2026-12-10; 4a wearable deferred by Ansh)
- **4b (built):** light section. Header: title + one intro line (no spec table: Ansh disliked the dead space it
  left under the title; the specs moved onto their parts in the list). Ansh's "render 1" (exploded + assembled in
  one white-backed frame, multiplied onto the ground) with 7 numbered callouts and the part list beside it. No caption.
- **4a (not built):** Ansh, 2026-12-10: "Just do 4B right now. Don't do any wearable CAD right now." Plan when it comes
  back: Cycles exploded render from the wearable CAD (`assets-src/trinkets/raw/imu.glb`, parts separate) with the
  same callouts. Note: that CAD still has an ST VL53L1X part on the PCB that isn't on the schematic: ask before showing.
- STEP 0 questions:
  - [x] Exploded view? Answer: rig = existing "render 1" (Downloads; `assets-src/athletic-load-management/rig-exploded.png`).
  - [x] Which parts to label? Claude proposed names (camera mount, tilt motor, tilt arm, pan motor, pan housing,
        electronics, base); Ansh didn't correct them. The PCB in the base is labelled "Electronics · Teensy 4.1 +
        motor drivers" (not confirmed whether it's a custom board or a carrier).
  - [x] Rig material? Answer: CF-PC. Camera: two-prong mount. Tripod: 1/4-20 thread.
  - [ ] Wearable enclosure material / clip / seal, drop or sweat testing: deferred with 4a.
- Built: `components/imu/RigCadSection.tsx`, copy in `content/imu-wearable.ts` (`rigCad`).

### 5 · Firmware + wireless link ✕ (skipped by Ansh, 2026-12-11)
- Firmware pipeline diagram: I2C bus → BMI088 driver (config verified by read-back) → on-device Mahony orientation →
  packetizer → BLE GATT.
- Drawn **217-byte packet** (seq, t0 timestamp, n, 10 × 21-byte samples).
- Design choices: drop, never truncate; sequence numbers expose gaps; timestamps per packet; health counters every 1 s.
- Measured delivery (see Facts). IMU-to-video sync (20 ms offset, tap test). Native unit tests + golden-byte tests.
- STEP 0 questions:
  - [ ] BLE dropouts / disconnects that were fixed, and what fixed them? Answer:
  - [ ] Cause of the ~0.15% device-side sample misses, or list as a known issue? Answer:
  - [x] 400 Hz (current) or 500 Hz (resume)? Answer: 400 Hz accel / 1 kHz gyro, the firmware values (answered in §2).
  - [ ] Include the rig's USB serial protocol (CRC-16 frames, watchdogs, fault codes) here or keep this wearable-only? Answer:

### 6 · From signal to jump ☑ (built 2026-12-11; page section 05; third layout)
- History: v1 looping video + two-trace plot + scrubber, v2 scroll story: both too confusing for a layman (Ansh).
- **v3 (current), planned with Ansh 2026-12-11:** the body and the signal share ONE time axis, so the link is seen,
  not explained. Top: video (phase pill) + live readouts (phase, vertical acceleration in g, air time stopwatch,
  jump height) and, after landing, the physics with the numbers: h = g·T² / 8 = 9.81 m/s² × (0.70 s)² / 8 = 60 cm
  (Ansh replaced the plain-language sentence with the equation). Below: one timeline (filmstrip of 9 frames at their times
  `jump-strip.webp`, the vertical acceleration with labelled phase bands Run-up / Push / In the air / Landing, one
  playhead through both) + a slider with snap buttons (Push, Take-off, In the air, Landing). Plays itself at half
  speed while idle and on screen; any touch hands control to the visitor, resumes after 6 s idle. Units stay in g
  (Ansh: no "× body weight"). Fits one laptop screen (1470×755). The "under the hood" cards (straightening the signal,
  detection rules) were removed by Ansh: only the evaluation metrics follow. Reduced motion: no self-play, parked mid-air.
- **Jump shown, swapped 2026-12-11** (Ansh: use the latest session in November, not his latest session): session
  20261129-171115 (gym, tracking rig, current wearable), last jump at 27.93 s: T = 0.714 s, h = 24.6 in (flight.py on its
  standard window; a 4 s window cuts the landing off and gives a wrong 0.22 s). Its video has an uneven frame rate, so
  `jump-clip.mp4` is re-timed frame by frame from the session's frame times. The latest session (20261204-112913)
  has an unfinalized video (no moov atom); 20261204-034857's jump shows someone else plus a bystander: not used.
- **Pause / Play** button by the timeline (Ansh, 2026-12-11): Pause holds until Play (scrubbing while paused doesn't
  auto-resume); Play hands it back to self-play.
- Swapping the jump: `scripts/media/jump_assets.py <volatyc/apps> <session> <window start> <window end>` (volatyc venv)
  rebuilds clip, poster, filmstrip and trace (`JUMP_OUT=<dir>` writes a preview elsewhere).
- **Final choice (Ansh, 2026-12-11): the session's FIRST jump**, untrimmed (window 6.5-13 s): take-off 10.116 s,
  T = 0.698 s, h = 23.5 in. Claude flagged that the athlete is far away, a bystander's face shows for ~1 s and the
  camera whips at the end; Ansh reviewed the clip and said it's fine.
- **Jump height is reported in inches** (Ansh, 2026-12-11): readout 24.6 in, equation h = g·T²/8 = 386 in/s² ×
  (0.714 s)² / 8 = 24.6 in, results row "0.70 in median error".
- Results: leave-one-athlete-out test, held-out athlete **not named on the page**.
- STEP 0 questions:
  - [x] Which numbers? Answer (Ansh, 2026-12-11): repo numbers only, never the resume's; run a leave-one-athlete-out
        test with Harris Koo held out. Done with `scripts/media/loao_flight.py` (volatyc apps venv): flight.py's six
        thresholds grid-searched on the other athletes (Ansh 19, Dylan 6, Rohan 5 = 30 jumps) + 23 no-jump windows
        (false flights <= 15%), then scored on Harris's 23 jumps: **23/23 found, 21/23 within 30 ms, median
        flight-time error 9.5 ms (p90 26 ms), median height error 1.78 cm (0.70 in)**. Chosen setting: PUSH_G 1.25
        (repo 1.5), ONSET_MAX_S 0.08 (repo 0.12), rest as the repo. (Repo defaults on Harris, for reference: 22/23
        within 30 ms, but they were tuned on all athletes incl. Harris.)
  - [x] Which jump to plot? Answer: any jump of Ansh's, plotted alongside the video, as a looped animation showing the
        steps. Assets: `jump-clip.mp4/.webm` (273.3-276.0 s), `jump-poster.webp`, `jump-trace.json`.
- Built: `components/imu/JumpSection.tsx`, copy in `content/imu-wearable.ts` (`jump`).

### 7 · Demonstration ☐
- Full system working. Suggested: a recorded session's video (rig following an athlete) with the synced IMU trace
  scrolling underneath and markers that pop at each jump (height, type), built from `apps/main/sessions/<id>/`.
  Fallback: a plain video clip.
- STEP 0 questions:
  - [ ] Synced video + trace, or plain clip? Answer:
  - [ ] Which session (best jumps, OK to show)? Answer:
  - [ ] Clip length? Answer:

---

## Done when
- [ ] All 8 sections (0-7) built and ticked above, answers recorded
- [ ] Every number traces to the Facts list or an answer here
- [ ] Desktop + mobile + reduced-motion checked, `npm run build` passes
- [ ] README status table updated
