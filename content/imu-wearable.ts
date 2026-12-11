// IMU wearable + tracking camera rig page (docs/portfolio/projects/imu-jump-wearable.md).
// Every fact traces to that file's "Facts verified from the codebase" list or an answer recorded there.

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
  tracking: { title: "Tracking", line: "Finds the athlete in the video" },
  sync: { title: "Sync", line: "Lines up video and IMU data" },
  metrics: {
    title: "Metrics",
    items: ["Jump count", "Jump height", "Flight time", "Jump type", "Landing impact"],
  },
  // Link labels name the connection (Ansh, 2026-12-10). The camera is a USB webcam, so its line says "USB";
  // USB serial is the rig's command link, on the "aims the camera" line. Lines are split to fit before the laptop.
  links: { video: ["USB"], imu: ["Bluetooth", "Low Energy"], aim: "Aims the camera · USB serial" },
};
