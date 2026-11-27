import type { Metadata } from "next";
import { FleetPassLab } from "./FleetPassLab";

export const metadata: Metadata = {
  title: "Fleet pass lab, Trafalgar 1805",
  description:
    "Development page for scene 3's ships on the chart: the 73 vessels at dawn, a low pass along both fleets, the drawings prepared in workers.",
  robots: { index: false, follow: false },
};

export default function FleetPassLabPage() {
  return <FleetPassLab />;
}
