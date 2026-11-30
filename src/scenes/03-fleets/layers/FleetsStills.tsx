"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { DESKTOP_QUERY, REDUCED_MOTION_QUERY } from "@/lib/media";
import { roadHandoff } from "../../handoff";
import { StillsIndex } from "../shiplist/StillsIndex";
import {
  FLEETS_STILLS,
  fleetsStillUrl,
  stillCaption,
  stillShares,
} from "./stills";

/**
 * Scene 3 as a sequence of stills, one per beat after the join and the
 * review's one per caption (the join is scene 2's last frame, whose still is
 * scene 2's night; `stills.ts`), rendered from the
 * scene itself (tests/e2e/stills.spec.ts, "renders one still per beat of
 * scene 3") into public/stills/scene-03/. Used where the chart can't run,
 * as scene 2's (02-road/layers/RoadStills.tsx):
 * - "stacked", for reduced motion: after scene 2's stills, each still with
 *   its caption as real text (the cards' hint cut: `stills.ts`), one after
 *   another in the page, no pin; the captions are in the HTML in every
 *   mode, the images load only in that mode;
 * - "crossfade", when WebGL is unavailable or its context is lost for good:
 *   inside scene 2's pinned stage, over scene 2's stills and under scene
 *   2's scrims, the still of scene 3's beat in progress by its scroll
 *   (`roadHandoff.screens`), crossfading about each beat's start (the
 *   review's in the gaps between its captions), under the
 *   scene's own chapter marker, date line and captions (Scene03Fleets.tsx,
 *   its stills' mode). Through the join scene 2's last still stands, as the
 *   chart's last frame does.
 * The images are decorative; the captions carry the story.
 */
export function FleetsStills({
  variant,
}: {
  variant: "stacked" | "crossfade";
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Stacked: the images only in the mode that shows them (desktop, reduced
  // motion).
  const [stacked, setStacked] = useState(false);

  useEffect(() => {
    if (variant !== "stacked") return;
    const mm = gsap.matchMedia();
    mm.add(
      { desktop: DESKTOP_QUERY, reduceMotion: REDUCED_MOTION_QUERY },
      (context) => {
        const { desktop, reduceMotion } = context.conditions ?? {};
        setStacked(Boolean(desktop && reduceMotion));
        return () => setStacked(false);
      },
    );
    return () => mm.revert();
  }, [variant]);

  useEffect(() => {
    if (variant !== "crossfade") return;
    const el = ref.current;
    if (!el) return;
    const images = Array.from(el.querySelectorAll<HTMLElement>("[data-still]"));
    const shares = new Array<number>(FLEETS_STILLS.length).fill(0);
    const shown = new Array<number>(FLEETS_STILLS.length).fill(-1);
    const tick = () => {
      stillShares(roadHandoff.screens, shares);
      images.forEach((img, i) => {
        if (shares[i] === shown[i]) return;
        shown[i] = shares[i];
        img.style.opacity = String(shares[i]);
      });
    };
    tick();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [variant]);

  if (variant === "crossfade") {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        data-fleets-stills="crossfade"
        className="absolute inset-0"
      >
        {FLEETS_STILLS.map(({ id }) => (
          // biome-ignore lint/performance/noImgElement: a static export, no image optimiser
          <img
            key={id}
            data-still={id}
            src={fleetsStillUrl(id)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-0"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      data-fleets-stills="stacked"
      className="hidden bg-deep-sea motion-reduce:block"
    >
      {FLEETS_STILLS.map(({ id, beat, captions }) => (
        <figure
          key={id}
          data-still={id}
          data-beat={beat}
          className="relative m-0"
        >
          {stacked ? (
            // biome-ignore lint/performance/noImgElement: a static export, no image optimiser
            <img
              src={fleetsStillUrl(id)}
              alt=""
              loading="lazy"
              className="block aspect-video w-full object-cover"
            />
          ) : null}
          {stacked && beat === "review" ? <StillsIndex /> : null}
          <figcaption className="px-[4.6vw] pt-[3vh] pb-[7vh] text-[clamp(16px,2.35vh,27px)] leading-[1.45] text-ink">
            {captions.map((id, i) => (
              <span
                key={id}
                data-caption={id}
                className={`block max-w-[34em]${i > 0 ? " mt-[0.9em]" : ""}`}
              >
                {stillCaption(id)}
              </span>
            ))}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
