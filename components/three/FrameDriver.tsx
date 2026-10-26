"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

// With frameloop="demand", requests a new frame every frame — but only while `active`
// (block on screen, motion allowed). 3D_GUIDE §7b rule 7.
// `maxFps` caps the idle-animation rate for heavy scenes (the hero draws ~1.4M triangles).
export function FrameDriver({ active, maxFps }: { active: boolean; maxFps?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const last = useRef(0);
  useEffect(() => {
    if (active) invalidate();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [active, invalidate]);
  useFrame(() => {
    if (!active) return;
    if (!maxFps) {
      invalidate();
      return;
    }
    const now = performance.now();
    const wait = Math.max(0, 1000 / maxFps - (now - last.current));
    last.current = now + wait;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      invalidate();
    }, wait);
  });
  return null;
}
