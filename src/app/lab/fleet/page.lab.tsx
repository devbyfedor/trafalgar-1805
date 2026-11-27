import type { Metadata } from "next";
import { FleetLab } from "./FleetLab";

export const metadata: Metadata = {
  title: "Fleet lab, Trafalgar 1805",
  description:
    "Development page for scene 3's ships: the drawings by type, heading, light and size, on the chart's sea.",
  robots: { index: false, follow: false },
};

export default function FleetLabPage() {
  return <FleetLab />;
}
