// IMU wearable + tracking camera rig page (docs/portfolio/projects/imu-jump-wearable.md).
// Every fact traces to that file's "Facts verified from the codebase" list or an answer recorded there.

// §0 Hero (Ansh, 2026-12-10): title + subtitle are his sentence split at "to"; he built every part;
// tools KiCad, PyTorch, Fusion 360; period Jan 2026 – Present; repo stays private (no GitHub link).
export const hero = {
  eyebrow: "Project",
  title: "Waist-mounted wearable + AI camera",
  subtitle: "To manage load in high-impact sports.",
  image: {
    src: "/project_media/athletic-load-management/hero.webp", // Ansh's "render 3" on white, cropped to the objects (1180 × 810); source in assets-src/
    alt: "Render of the waist-mounted IMU wearable next to the pan-tilt camera rig",
  },
};

// §1 System at a glance: the flow only, no part numbers or specs (Ansh, 2026-12-10). Device images are cut from
// Ansh's render (landing/renders/jump-load.webp). Metrics: Ansh wants all five shown.
export const system = {
  rig: {
    title: "Camera rig",
    line: "Films the athlete",
    img: { src: "/project_media/athletic-load-management/system-rig.webp", w: 567, h: 654 },
  },
  wearable: {
    title: "IMU wearable",
    line: "Measures their motion",
    img: { src: "/project_media/athletic-load-management/system-wearable.webp", w: 422, h: 449 },
  },
  laptop: { title: "Laptop", line: "Runs the software" },
  tracking: { title: "Tracking", line: "Computer vision pipeline" },
  sync: { title: "Sync", line: "Lines up video and IMU data" },
  metrics: {
    title: "Metrics",
    items: ["Jump count", "Jump height", "Flight time", "Jump type", "Landing impact"],
  },
  // Link labels name the connection (Ansh, 2026-12-10). The camera is a USB webcam, so its line says "USB";
  // USB serial is the rig's command link, on the "aims the camera" line. Lines are split to fit before the laptop.
  links: { video: ["USB"], imu: ["Bluetooth", "Low Energy"], aim: "Aims the camera · USB serial" },
};

// §2 The board (Ansh, 2026-12-10): 2-layer KiCad board, everything hand-soldered, the BMI088 (LGA) reflowed in an
// oven. 400 mAh 3.7 V cell charged by the XIAO's own charger. Part reasons are Ansh's words, lightly trimmed. Sensor
// config is the firmware's (accel ±24 g at 400 Hz, gyro ±2000 °/s at 1 kHz). Schematic + layout are his slide
// images; the board render is his "render 2". Part images are Cycles renders of single parts from his CAD
// (scripts/renders/render_part.py on assets-src/trinkets/raw/imu.glb), except the battery: a product photo of the
// same 3.7 V 400 mAh LiPo pouch Ansh picked (robu.in), source in assets-src/.
// Battery life 8 h: Ansh asked for it from the current draw and wants it stated plainly (no "estimated" on the
// page). Derivation: no power saving in the firmware (CPU at default 160 MHz, BLE interval 7.5-15 ms, 40
// notifications/s) → ESP32-C3 + radio ≈ 40 mA, BMI088 ≈ 5 mA (gyro normal mode), LEDs off → ≈ 45 mA;
// 400 mAh ÷ 45 mA ≈ 8.9 h, 8 h usable.
// `blend`: a white-backed photo, multiplied onto its tile so the white drops out.
const part = (name: string, w: number, h: number, blend = false) => ({
  src: `/project_media/athletic-load-management/part-${name}.webp`,
  w,
  h,
  blend,
});
const parts = {
  xiao: part("xiao", 520, 345),
  bmi088: part("bmi088", 520, 364),
  battery: part("battery", 560, 473, true),
  usbc: part("usbc", 371, 520),
};

export const board = {
  intro: "I designed the board in KiCad and soldered it by hand. The BMI088 is a tiny LGA package, so it went through a reflow oven.",
  spec: "2-layer PCB · KiCad · Hand-soldered · BMI088 reflowed",
  schematic: {
    src: "/project_media/athletic-load-management/board-schematic.webp",
    w: 2020,
    h: 820,
    caption: "Schematic · KiCad · tap to open full size",
  },
  layout: {
    src: "/project_media/athletic-load-management/board-layout.webp",
    w: 950,
    h: 1474,
    caption: "PCB layout · 2 layers",
  },
  render: {
    src: "/project_media/athletic-load-management/board-render.webp",
    w: 1786,
    h: 723,
    caption: "Assembled board in its case, and the closed case",
  },
  // Signal + power diagram. Data links solid, power links dashed.
  diagram: {
    imu: { title: "BMI088", line: "Accel + gyro", img: parts.bmi088 },
    mcu: { title: "XIAO ESP32-C3", line: "Reads, filters, packs, sends", img: parts.xiao },
    laptop: { title: "Laptop", line: "Receives the stream" },
    battery: { title: "Battery", line: "3.7 V · 400 mAh", img: parts.battery },
    usb: { title: "USB-C", line: "Charging + flashing", img: parts.usbc },
    links: { i2c: "I2C · 400 kHz", rail: "3.3 V", ble: "Bluetooth LE 5", charge: "Charges on the XIAO", usb: "5 V" },
  },
  parts: [
    {
      title: "XIAO ESP32-C3",
      spec: "RISC-V · BLE 5 · Battery charger on board",
      line: "Plenty of processing, Bluetooth and battery charging built in, in a very small footprint. The best dev board for quick prototyping.",
      img: parts.xiao,
    },
    {
      title: "Bosch BMI088",
      spec: "Accel ±24 g at 400 Hz · Gyro ±2000 °/s at 1 kHz",
      line: "High accel and gyro range for high-impact moves like jumps. Volleyball landings clip at ±6 g, so it runs at ±24 g.",
      img: parts.bmi088,
    },
    {
      title: "400 mAh battery",
      spec: "3.7 V · USB-C charging · 8 h battery life",
      line: "Charges through the XIAO's own charger over USB-C and streams for 8 hours on a charge.",
      img: parts.battery,
    },
  ],
};

// §3 Power: the rig's battery pack (Ansh, 2026-12-10). 4S1P 18650s, 3000 mAh per cell; BMS with balancing,
// over/undervoltage and short-circuit protection; 3D-printed box that slides onto the tripod. Power path from
// volatyc docs/HARDWARE.md (5 A blade fuse, buck → diode → Teensy VIN, diode between VIN and VUSB).
// Battery life 10 h, calculated (Ansh asked; state it plainly on the page):
//   pack 4 × 3.7 V × 3.0 Ah = 44.4 Wh.
//   motors: ~110 mA measured during an open-loop spin (HARDWARE.md), taken for BOTH axes all the time at
//   14.8 V → 2 × 0.11 × 14.8 ≈ 3.3 W (tracking is mostly small corrections, so this is the high side).
//   electronics: Teensy 4.1 ~100 mA at 5 V + 2 encoders ~15 mA at 3.3 V ≈ 0.6 W, through an ~85% buck ≈ 0.7 W.
//   total ≈ 4.0 W → 44.4 Wh / 4.0 W ≈ 11 h; ~95% usable to the BMS cutoff → ~10.5 h → "10 h".
// The camera runs on its own battery / the laptop's USB, so it isn't on this pack.
const rigImg = (name: string, w: number, h: number) => ({ src: `/project_media/athletic-load-management/${name}.webp`, w, h });

export const power = {
  intro: "I built the rig's pack from four 18650 cells in series, with a BMS for balancing and protection. It sits in a 3D-printed box that slides onto the tripod.",
  // Renders from the deck's "Custom battery" slide (transparent PNGs), then the shop photo.
  views: [
    { src: "/project_media/athletic-load-management/rig-pack-exploded.webp", w: 431, h: 700, caption: "Exploded", alt: "Exploded render of the pack: printed lid, BMS board, four 18650 cells and the printed box with its tripod slide" },
    { src: "/project_media/athletic-load-management/rig-pack-assembled.webp", w: 466, h: 700, caption: "Assembled box", alt: "Render of the assembled battery box with its tripod slide and power leads" },
    { src: "/project_media/athletic-load-management/rig-pack-cutaway.webp", w: 467, h: 700, caption: "Cutaway", alt: "Cutaway render of the battery box showing the four cells and the BMS on top" },
  ],
  photo: {
    src: "/project_media/athletic-load-management/rig-pack-photo.webp",
    w: 900,
    h: 1080,
    caption: "The real pack, before boxing",
  },
  diagram: {
    // Images: the deck's assembled / cutaway pack renders; the rest are Cycles renders of the parts' STEP files
    // (scripts/renders/render_part.py; sources in assets-src/athletic-load-management/*.step).
    pack: { title: "4S pack", line: "14.8 V · 44.4 Wh", img: rigImg("rig-pack-assembled", 466, 700) },
    protect: { title: "BMS + fuse", line: "Protection · 5 A fuse", img: rigImg("rig-pack-cutaway", 467, 700) },
    drivers: { title: "Motor drivers", line: "2× SimpleFOC Mini", img: rigImg("part-simplefoc-mini", 560, 424) },
    motors: { title: "Gimbal motors", line: "Pan + tilt", img: rigImg("part-gl35", 560, 508) },
    buck: { title: "Buck converter", line: "Steps down the pack", img: rigImg("part-buck", 560, 413) },
    teensy: { title: "Teensy 4.1", line: "Controls the gimbal arm", img: rigImg("part-teensy", 560, 279) },
    links: { pack: "14.8 V", motor: "Motor supply", phases: "3-phase", logic: "Diode" },
  },
  // Key facts as a spec table in the header (Ansh, 2026-12-10: no cards, no bullets).
  specs: [
    // Non-breaking spaces keep each number with its unit.
    { label: "Cells", value: "4 × 18650, 4S1P, 3000\u00a0mAh" },
    { label: "Voltage", value: "14.8\u00a0V nominal, 16.8\u00a0V full" },
    { label: "Energy", value: "44.4\u00a0Wh" },
    { label: "BMS", value: "Balancing, overvoltage, undervoltage, short circuit" },
    { label: "Fuse", value: "5\u00a0A blade fuse" },
    { label: "Battery life", value: "10\u00a0h (4\u00a0W while tracking)" },
  ],
};

// §4 CAD, camera rig only for now (Ansh, 2026-12-10: wearable CAD later). Printed parts in CF-PC; camera on a
// two-prong mount; tripod via 1/4-20 thread. Part names are Claude's reading of the render, sent to Ansh, not
// corrected; the PCB is labelled by what §3 establishes (Teensy 4.1 + SimpleFOC Minis). Pan / tilt facts from
// volatyc docs/HARDWARE.md. Image: Ansh's "render 1" (exploded + assembled in one frame, transparent).
export const rigCad = {
  intro: "I designed the rig in Fusion 360 and printed every structural part in carbon-fibre polycarbonate.",
  render: {
    src: "/project_media/athletic-load-management/rig-exploded.webp",
    w: 1337,
    h: 961,
    alt: "Exploded render of the camera rig beside the assembled rig with the camera mounted",
  },
  // Callouts: position on the render in % (x, y), numbered in the part list. The specs live on their parts
  // (Ansh, 2026-12-10: no separate spec table here, it left dead space and repeated the list).
  parts: [
    { name: "Camera mount", detail: "Two-prong · DJI Osmo Action 5", x: 15, y: 28 },
    { name: "Tilt motor", detail: "GL35 · 14-bit encoder · continuous rotation", x: 33.5, y: 11 },
    { name: "Tilt arm", detail: "CF-PC", x: 50, y: 21 },
    { name: "Pan motor", detail: "GL35 · 14-bit encoder · ±175°, wires through the 6\u00a0mm hollow shaft, no slip ring", x: 31, y: 46 },
    { name: "Pan housing", detail: "CF-PC", x: 30, y: 67 },
    { name: "Electronics", detail: "Teensy 4.1 + motor drivers", x: 38, y: 78 },
    { name: "Base", detail: "1/4-20 tripod thread", x: 43, y: 92.5 },
  ],
};


// §6 From signal to jump (page section 05). Numbers: Ansh, 2026-12-11: "use numbers from the repo", run a
// leave-one-athlete-out test with one athlete held out (not named on the page), no resume numbers.
// LOAO (2026-12-11, volatyc flight.py, script kept in the portfolio docs): thresholds grid-searched on the other 3
// athletes' 30 hand-marked jumps + 23 no-jump windows (false flights <= 15%), chosen setting scored on the held-out
// athlete's 23 jumps: 23/23 found, 21/23 within 30 ms, median flight-time error 9.5 ms (p90 26 ms), median height
// error 1.78 cm (0.70 in). The jump shown: Ansh, session 20260318-195138 at 274.62 s; detector T = 0.701 s,
// h = 0.603 m (take-off 12 ms after the hand mark, landing 2 ms after). Trace + events from flight.py in
// /project_media/athletic-load-management/jump-trace.json.
export const jump = {
  intro: "How one of my jumps goes from raw sensor data to a height. Scroll through it.",
  video: {
    mp4: "/project_media/athletic-load-management/jump-clip.mp4",
    webm: "/project_media/athletic-load-management/jump-clip.webm",
    poster: "/project_media/athletic-load-management/jump-poster.webp",
  },
  trace: "/project_media/athletic-load-management/jump-trace.json",
  // Scroll story (Ansh, 2026-12-11): first how the IMU's acceleration becomes vertical acceleration, then the
  // detector's steps on the vertical trace only. `mode` sets the stage; `hold` is where the video freezes (seconds
  // into the clip, or an event key + offset). Peaks are from the trace: push 6.7 g, landing 5.8 g, air mean 0.04 g.
  // Rotation check: the sensor's acceleration rotated by its logged orientation reproduces the logged vertical
  // acceleration (correlation 1.0, rms 0.06 m/s²).
  story: [
    { part: "From sensor to vertical", mode: "axes", hold: { t: 0.7 }, title: "The sensor feels three directions", line: "The IMU on my lower back measures acceleration along its own three axes, 400 times a second. Run, lean or twist and all three change." },
    { part: "From sensor to vertical", mode: "tilt", hold: { t: 1.0 }, title: "It knows how it's tilted", line: "The gyroscope tracks how the sensor is turned. A filter fuses gyro and accelerometer into the sensor's orientation for every sample." },
    { part: "From sensor to vertical", mode: "vertical", hold: { t: 1.2 }, title: "Rotate it into the room", line: "Each sample is rotated by that orientation into the room's frame and only the vertical part is kept. Standing still reads 1 g; in the air it reads 0 g." },
    { part: "Finding the jump", mode: "push", hold: { at: "cross", d: 0 }, title: "Push", line: "To jump, I drive into the floor: vertical acceleration climbs to 6.7 g." },
    { part: "Finding the jump", mode: "takeoff", hold: { at: "takeoff", d: 0.03 }, title: "Take-off", line: "The moment my feet leave the floor it plunges through 0 g. That's take-off." },
    { part: "Finding the jump", mode: "air", hold: { at: "takeoff", d: 0.35 }, title: "In the air", line: "With nothing to push against it hovers around 0 g. The stopwatch runs." },
    { part: "Finding the jump", mode: "landing", hold: { at: "landing", d: 0.06 }, title: "Landing", line: "Landing is the hardest hit, 5.8 g. The stopwatch stops at 0.70 s." },
    { part: "Finding the jump", mode: "height", hold: { t: 2.6 }, title: "Height", line: "Time in the air gives height: h = g·T² / 8. 0.70 s in the air is a 60 cm jump." },
  ],
  results: {
    title: "Tested on an athlete it never saw",
    line: "Leave one athlete out: thresholds tuned on three athletes (30 jumps), then scored on a fourth athlete's 23 hand-marked jumps.",
    rows: [
      { label: "Jumps found", value: "23 / 23" },
      { label: "Within 30 ms", value: "21 / 23 flight times" },
      { label: "Flight time", value: "9.5\u00a0ms median error" },
      { label: "Height", value: "1.8\u00a0cm median error" },
    ],
  },
};
