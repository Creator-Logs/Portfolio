// IMU wearable + tracking camera rig, built one section per session per docs/portfolio/projects/imu-jump-wearable.md.
// Lives on the existing `athletic-load-management` slug so the landing links resolve.
import type { Metadata } from "next";
import { ImuHero } from "@/components/imu/ImuHero";
import { SystemDiagram } from "@/components/imu/SystemDiagram";
import { BoardSection } from "@/components/imu/BoardSection";
import { PowerSection } from "@/components/imu/PowerSection";
import { RigCadSection } from "@/components/imu/RigCadSection";
import { JumpSection } from "@/components/imu/JumpSection";
import { NextProject } from "@/components/project/NextProject";

export const metadata: Metadata = {
  title: "Waist-Mounted Wearable + AI Camera · Ansh Gupta",
  description:
    "A waist-mounted IMU wearable and an AI camera rig that follows the athlete, synced on a laptop into per-jump metrics to manage load in high-impact sports.",
};

export default function ImuWearablePage() {
  return (
    <main>
      <ImuHero />
      <SystemDiagram />
      <BoardSection />
      <RigCadSection />
      <PowerSection />
      <JumpSection />
      <NextProject slug="steering-wheel" />
    </main>
  );
}
