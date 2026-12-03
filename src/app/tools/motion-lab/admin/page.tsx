import type { Metadata } from "next";
import MotionLabAdmin from "@/components/tools/motionlab/MotionLabAdmin";

export const metadata: Metadata = {
  title: "Motion Lab admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function MotionLabAdminPage() {
  return <MotionLabAdmin />;
}
