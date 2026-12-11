// IMU wearable + tracking camera rig page (docs/portfolio/projects/imu-jump-wearable.md).
// Every fact traces to that file's "Facts verified from the codebase" list or an answer recorded there.
import type { IndexItem } from "@/components/project/SectionIndex";

// Built sections only; later sessions add theirs (ids are the anchors, n is the number key).
export const sections: IndexItem[] = [
  { id: "intro", n: "00", label: "Intro" },
  { id: "system", n: "01", label: "System at a glance" },
];

// §1 System at a glance. Device images are cut from Ansh's render (landing/renders/jump-load.webp).
// Metrics: Ansh (2026-12-10) wants all five shown as part of the system.
export const system = {
  rig: {
    title: "Camera rig",
    line: "Osmo Action 5 on a pan-tilt arm",
    spec: "Teensy 4.1 · 2× GL35 · FOC",
    img: { src: "/project_media/athletic-load-management/system-rig.webp", w: 567, h: 654 },
  },
  wearable: {
    title: "IMU wearable",
    line: "Custom PCB on the back waistband",
    spec: "BMI088 · XIAO ESP32-C3",
    img: { src: "/project_media/athletic-load-management/system-wearable.webp", w: 422, h: 449 },
  },
  tracking: {
    title: "Subject tracking",
    line: "Keeps one athlete in frame",
    spec: "YOLOX · BoT-SORT · RTMPose",
  },
  sync: {
    title: "Sync",
    line: "Video and IMU on one timeline",
    steps: ["Wearable clock → laptop clock", "20 ms IMU offset (tap test)", "Video shift from jumps"],
  },
  metrics: {
    title: "IMU metrics",
    line: "Per jump, from the synced trace",
    items: ["Jump count", "Jump height", "Flight time", "Jump type", "Landing impact"],
  },
  // Laptop photo: "MacBook Pro transparency.png", Wikimedia Commons, CC BY 2.0, derived from a photo by Jarkko Laine
  // (flickr.com/photos/jarkko/110383175). Cropped to its outline. Ansh: no credit line on or next to the image.
  laptop: { src: "/project_media/athletic-load-management/system-laptop.webp", w: 748, h: 582 },
  links: {
    video: ["Video", "USB webcam"], // short lines: they sit in the gap before the laptop
    imu: ["BLE · 400 Hz", "40 packets/s"],
    setpoints: "Tracking setpoints · USB serial",
  },
};
