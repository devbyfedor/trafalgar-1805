import type { Metadata } from "next";
import { ExpectsLab } from "./ExpectsLab";

export const metadata: Metadata = {
  title: "England expects lab, Trafalgar 1805",
  description: "Development page for scene 4's look: the Victory at noon.",
  robots: { index: false, follow: false },
};

export default function ExpectsLabPage() {
  return <ExpectsLab />;
}
