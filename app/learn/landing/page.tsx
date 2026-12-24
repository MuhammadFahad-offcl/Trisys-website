import type { Metadata } from "next";

import { LandingView } from "@/components/learn/LandingView";
import { productName } from "@/content/learn/tools";

export const ensureStatic = "navigation";
export const metadata: Metadata = {
  title: `${productName}: your all-in-one AI ecosystem for education`,
  description: "One workspace for teachers, students and school leaders. A mobile concept.",
};

export default function LandingPage() {
  return <LandingView />;
}
