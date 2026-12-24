"use client";

import { MotionConfig } from "motion/react";

/** Slides, flips and springs become instant for people who ask for reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
