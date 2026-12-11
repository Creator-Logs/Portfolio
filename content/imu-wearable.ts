// IMU wearable + tracking camera rig page (docs/portfolio/projects/imu-jump-wearable.md).
// Every fact traces to that file's "Facts verified from the codebase" list or an answer recorded there.
import type { IndexItem } from "@/components/project/SectionIndex";

// Built sections only; later sessions add theirs (ids are the anchors, n is the number key).
export const sections: IndexItem[] = [
  { id: "intro", n: "00", label: "Intro" },
  { id: "system", n: "01", label: "System at a glance" },
];

// §1 System at a glance. Metrics: Ansh (2026-12-10) wants all five shown as part of the system.
export const system = {
  rig: {
    title: "Camera rig",
    line: "Osmo Action 5 on a pan-tilt arm",
    spec: "Teensy 4.1 · 2× GL35 · FOC",
  },
  wearable: {
    title: "IMU wearable",
    line: "Custom PCB on the back waistband",
    spec: "BMI088 · XIAO ESP32-C3",
  },
  tracking: {
    title: "Subject tracking",
    line: "Keeps one athlete in frame",
    spec: "YOLOX · BoT-SORT · RTMPose",
  },
  sync: {
    title: "Sync",
    line: "Video and IMU on one timeline",
    steps: ["Wearable clock → laptop clock", "20 ms IMU offset (tap test)", "Video shift measured from jumps"],
  },
  metrics: {
    title: "IMU metrics",
    line: "Per jump, from the synced trace",
    items: ["Jump count", "Jump height", "Flight time", "Jump type", "Landing impact"],
  },
  links: {
    video: "Video · USB webcam",
    imu: ["BLE · 400 Hz", "40 packets/s"], // two lines: the arrow is short
    setpoints: "Tracking setpoints · USB serial",
  },
};
