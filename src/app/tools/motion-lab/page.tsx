import type { Metadata } from "next";
import MotionLab from "@/components/tools/motionlab/MotionLab";

export const metadata: Metadata = {
  title: "CODEship Motion Lab",
  description: "Camera movement games for CODEship classes. Instructors only.",
  robots: { index: false, follow: false, nocache: true },
};

export default function MotionLabPage() {
  return <MotionLab />;
}
