import type { Metadata } from "next";

import { LearnApp } from "@/components/learn/LearnApp";
import { productName } from "@/content/learn/tools";

export const ensureStatic = "navigation";
export const metadata: Metadata = {
  title: `${productName}: AI workspace for schools`,
  description: "Plan lessons, guide homework and see who needs help. A mobile concept.",
};

export default function LearnPage() {
  return <LearnApp />;
}
