"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { DESKTOP_QUERY, REDUCED_MOTION_QUERY } from "@/lib/media";
import { expectsContent } from "../content";
import { EXPECTS_STILLS, expectsStillUrl, stillShares } from "./stills";

/**
 * Scene 4 as a sequence of stills, one a beat with a caption (`stills.ts`),
 * rendered from the scene itself (tests/e2e/stills.spec.ts, "renders one
 * still per beat of scene 4") into public/stills/scene-04/. Used where the
 * painting can't run, as scene 3's (03-fleets/layers/FleetsStills.tsx):
 * - "stacked", for reduced motion: after scene 3's stills, each still with
 *   its captions as real text, one after another in the page, no pin; the
 *   captions are in the HTML in every mode, the images load only in that
 *   mode;
 * - "crossfade", without WebGL or when scene 4's own context is lost for
 *   good: inside scene 4's sticky stage, under its own chapter marker, date
 *   line and captions (Scene04Expects.tsx, its stills' mode), the still of
 *   the stretch in progress by the scene's scroll (`screens`), crossfading
 *   between captions. Through the join scene 3's last still stands in scene
 *   2's stage under it, as the chart's last frame does.
 * The images are decorative; the captions carry the story.
 */
export function ExpectsStills({
  variant,
  screens,
}: {
  variant: "stacked" | "crossfade";
  /** Crossfade: scene 4's screens of scroll, read every tick. */
  screens?: () => number;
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
    if (variant !== "crossfade" || !screens) return;
    const el = ref.current;
    if (!el) return;
    const images = Array.from(el.querySelectorAll<HTMLElement>("[data-still]"));
    const shares = new Array<number>(EXPECTS_STILLS.length).fill(0);
    const shown = new Array<number>(EXPECTS_STILLS.length).fill(-1);
    const tick = () => {
      stillShares(screens(), shares);
      images.forEach((img, i) => {
        if (shares[i] === shown[i]) return;
        shown[i] = shares[i];
        img.style.opacity = String(shares[i]);
      });
    };
    tick();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [variant, screens]);

  if (variant === "crossfade") {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        data-expects-stills="crossfade"
        className="absolute inset-0"
      >
        {EXPECTS_STILLS.map(({ id }) => (
          // biome-ignore lint/performance/noImgElement: a static export, no image optimiser
          <img
            key={id}
            data-still={id}
            src={expectsStillUrl(id)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-0"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      data-expects-stills="stacked"
      className="hidden bg-deep-sea motion-reduce:block"
    >
      {EXPECTS_STILLS.map(({ id, beat, captions }) => (
        <figure
          key={id}
          data-still={id}
          data-beat={beat}
          className="relative m-0"
        >
          {stacked ? (
            // biome-ignore lint/performance/noImgElement: a static export, no image optimiser
            <img
              src={expectsStillUrl(id)}
              alt=""
              loading="lazy"
              className="block aspect-video w-full object-cover"
            />
          ) : null}
          <figcaption className="px-[4.6vw] pt-[3vh] pb-[7vh] text-[clamp(16px,2.35vh,27px)] leading-[1.45] text-ink">
            {captions.map((caption, i) => (
              <span
                key={caption}
                data-caption={caption}
                className={`block max-w-[34em]${i > 0 ? " mt-[0.9em]" : ""}`}
              >
                {expectsContent.captions[caption]}
              </span>
            ))}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
