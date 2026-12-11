// IMU wearable + tracking camera rig, built one section per session per docs/portfolio/projects/imu-jump-wearable.md.
// Lives on the existing `athletic-load-management` slug so the landing links resolve.
import type { Metadata } from "next";
import { SystemDiagram } from "@/components/imu/SystemDiagram";
import { NextProject } from "@/components/project/NextProject";
import { SectionIndex } from "@/components/project/SectionIndex";
import { ChapterHeader } from "@/components/ui/ChapterHeader";
import { SpecLine } from "@/components/ui/SpecLine";
import { sections } from "@/content/imu-wearable";

export const metadata: Metadata = {
  title: "IMU Wearable + Tracking Camera Rig · Ansh Gupta",
  description:
    "A custom-PCB IMU wearable streaming over BLE and a pan-tilt camera rig that follows the athlete, synced on a laptop into per-jump metrics.",
};

export default function ImuWearablePage() {
  return (
    <main>
      <SectionIndex items={sections} />
      {/* PLACEHOLDER until §0 Hero is built (working title approved by Ansh 2026-12-10). */}
      <section id="intro" className="px-page flex min-h-[70svh] flex-col justify-end gap-6 pt-32 pb-12">
        <ChapterHeader number="03" eyebrow="Project" lines={["IMU Wearable +", "Tracking Camera Rig"]} as="h1" />
        <SpecLine>Custom PCB · BMI088 · BLE · Pan-tilt camera rig</SpecLine>
      </section>
      <SystemDiagram />
      <NextProject slug="steering-wheel" />
    </main>
  );
}
