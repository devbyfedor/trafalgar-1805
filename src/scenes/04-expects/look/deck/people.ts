import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Colour } from "../builders";
import type { Kit } from "../hull/kit";
import {
  buildFigure,
  builtSink,
  type Dress,
  type FigureSpec,
  flatSink,
  type Pose,
} from "./figure";
import {
  BITTS_SHOT,
  type DeckPlan,
  type DeckState,
  MARINES_DISPERSED,
} from "./plan";

/**
 * The people of the Victory's quarterdeck and poop at the close-up's
 * minute (A2 part 3; docs/history-notes.md, "Scene 4: England expects",
 * "The quarterdeck", and the chronology's beats 4 and 5): who stands
 * where, how each is dressed and what he is doing. People in a scene: no
 * portraits, a man is known by his height, his dress and his place.
 *
 * 12.47, the shot through the fore-brace bitts: Nelson and Hardy, who
 * walk the clear deck amidships side by side, stop and look at each other
 * (Beatty). Before it they walk; from it they stand turned to each other,
 * Hardy on the starboard hand. The helmsmen keep the wheel (four of its
 * spokes went at 12.42; it still steers), a quartermaster and the master
 * by them; the officers of the deck look on; the guns' crews wait at their
 * guns (she cannot fire yet); the marines, drawn up on the poop until the
 * shot of 12.44 killed eight of them, stand dispersed about the poop and
 * along the bulwarks, as Nelson ordered; the signal lieutenant and his
 * people on the poop. No dead, no wounded and no blood are drawn.
 */

// ---- The pigments of their dress ----------------------------------------------

const NAVY: Colour = "#222b45";
const NAVY_WORN: Colour = "#2c3650";
const WHITE: Colour = "#e9e4d6";
const CANVAS: Colour = "#d8d0bd";
const CANVAS_GREY: Colour = "#c3bcaa";
const BLACK: Colour = "#1b1b20";
const RED: Colour = "#a53a2d";
const SHIRT_CHECK: Colour = "#b9c0c6";
const JACKET: Colour = "#35435e";
const STRAW: Colour = "#c9b27a";

const HAIR: readonly Colour[] = ["#3a2c22", "#5a4330", "#2a2422", "#7a6244"];

const nelson: Dress = {
  coat: {
    colour: NAVY_WORN,
    front: WHITE,
    cuffs: NAVY_WORN,
    skirts: "long",
    epaulettes: 2,
    lace: true,
    stars: true,
  },
  legs: { kind: "breeches", colour: WHITE, lower: WHITE },
  feet: BLACK,
  hat: { kind: "cocked", colour: BLACK, shade: true },
  hair: "#cbc4b6",
  queue: true,
  emptyRight: true,
};

const hardy: Dress = {
  coat: {
    colour: NAVY,
    front: WHITE,
    cuffs: NAVY,
    skirts: "long",
    epaulettes: 2,
    lace: true,
  },
  legs: { kind: "breeches", colour: WHITE, lower: BLACK },
  feet: BLACK,
  hat: { kind: "cocked", colour: BLACK },
  hair: "#6b5540",
  queue: true,
};

const lieutenant = (hair: Colour): Dress => ({
  coat: { colour: NAVY, front: WHITE, cuffs: WHITE, skirts: "long" },
  legs: { kind: "breeches", colour: WHITE, lower: WHITE },
  feet: BLACK,
  hat: { kind: "cocked", colour: BLACK },
  hair,
  queue: true,
});

const master = (hair: Colour): Dress => ({
  coat: { colour: NAVY, front: NAVY, skirts: "long" },
  legs: { kind: "trousers", colour: CANVAS_GREY },
  feet: BLACK,
  hat: { kind: "round", colour: BLACK },
  hair,
});

const midshipman = (hair: Colour): Dress => ({
  coat: { colour: NAVY, front: WHITE, skirts: "short" },
  legs: { kind: "trousers", colour: WHITE },
  feet: BLACK,
  hat: { kind: "round", colour: BLACK },
  hair,
});

const marine = (hair: Colour, musket = true): Dress => ({
  coat: {
    colour: RED,
    front: RED,
    cuffs: "#27314d",
    skirts: "short",
    belts: true,
  },
  legs: { kind: "breeches", colour: WHITE, lower: BLACK },
  feet: BLACK,
  hat: { kind: "round", colour: BLACK, band: WHITE, plume: WHITE },
  hair,
  carry: musket ? "musket" : undefined,
});

const marineOfficer = (hair: Colour): Dress => ({
  coat: {
    colour: RED,
    front: "#27314d",
    cuffs: "#27314d",
    skirts: "long",
    epaulettes: 1,
  },
  legs: { kind: "breeches", colour: WHITE, lower: BLACK },
  feet: BLACK,
  hat: { kind: "cocked", colour: BLACK },
  hair,
});

/** A seaman, each a little different: a jacket, a shirt or stripped; a round hat, a kerchief or bare-headed. */
function seaman(rnd: () => number, carry?: Dress["carry"]): Dress {
  const top = rnd();
  const head = rnd();
  const hair = HAIR[Math.floor(rnd() * HAIR.length)];
  const legs: Dress["legs"] = {
    kind: "trousers",
    colour: rnd() < 0.7 ? CANVAS : CANVAS_GREY,
  };
  const hat: Dress["hat"] =
    head < 0.45
      ? { kind: "round", colour: rnd() < 0.7 ? BLACK : STRAW }
      : head < 0.8
        ? {
            kind: "kerchief",
            colour: rnd() < 0.5 ? "#8c3b30" : "#2b2c33",
          }
        : undefined;
  if (top < 0.34)
    return {
      coat: { colour: JACKET, front: SHIRT_CHECK, skirts: "short" },
      legs,
      feet: rnd() < 0.5 ? BLACK : "bare",
      hat,
      hair,
      queue: rnd() < 0.5,
      carry,
    };
  return {
    shirt: top < 0.93 ? (rnd() < 0.5 ? WHITE : SHIRT_CHECK) : "bare",
    legs,
    feet: "bare",
    hat,
    hair,
    queue: rnd() < 0.5,
    carry,
  };
}

/** A helmsman: a seaman as he comes, in a blue jacket or a checked shirt and grey canvas (four men all in white read as one pale patch under the poop). */
function helmsman(d: Dress, jacket: boolean): Dress {
  return {
    ...d,
    coat: jacket
      ? { colour: JACKET, front: SHIRT_CHECK, skirts: "short" }
      : undefined,
    shirt: jacket ? undefined : SHIRT_CHECK,
    legs: { kind: "trousers", colour: jacket ? CANVAS : CANVAS_GREY },
  };
}

// ---- How they stand ------------------------------------------------------------

/** At ease, the weight on one leg. */
const EASY: Pose = {
  legL: [4, 6],
  legR: [-3, 0],
  armL: [5, 3, 16],
  armR: [-3, 3, 12],
};
/** The hands clasped behind the back, as an officer walks his deck. */
const BEHIND: Pose = {
  legL: [3, 4],
  legR: [-2, 0],
  armL: [-16, 3, 54, 150],
  armR: [-16, 3, 54, 150],
};
/** The arms folded on the chest. */
const FOLDED: Pose = {
  lean: -2,
  legL: [5, 6],
  legR: [-4, 0],
  armL: [16, 3, 96, 82],
  armR: [20, 3, 100, 80],
};
/** Mid-stride. */
const WALK: Pose = {
  lean: 3,
  legL: [22, 8],
  legR: [-18, 14],
  armL: [-18, 6, 14],
  armR: [20, 6, 22],
};
/** The hands on the wheel's spokes. */
const STEER: Pose = {
  lean: 6,
  legL: [14, 10],
  legR: [-12, 4],
  armL: [44, 8, 64, 22],
  armR: [50, 8, 58, 18],
};
/** Crouched by a gun, a hand on a knee. */
const CROUCH: Pose = {
  lean: 22,
  legL: [72, 118],
  legR: [48, 128],
  armL: [44, 8, 50],
  armR: [30, 10, 40],
  head: [0, -12],
};
/** Ducked from the splinters: bent low, the arms thrown up over the head. */
const FLINCH: Pose = {
  lean: 34,
  head: [0, 28],
  legL: [40, 66],
  legR: [18, 60],
  armL: [150, 26, 104],
  armR: [138, 18, 112],
};
/** A musket at the shoulder: the left hand under its butt. */
const SHOULDER_ARMS: Pose = {
  legL: [0, 0],
  legR: [0, 0],
  armL: [6, 4, 62],
  armR: [0, 6, 6],
};

/**
 * The people of the deck at its minute, built or drawn flat.
 */
export function buildPeople(k: Kit, plan: DeckPlan, deck: DeckState): void {
  const way = deck.people;
  if (way === "none") return;
  const { solid, lines } = k.parts;
  const rnd = k.rng("deck-people");
  const built = builtSink(solid, lines);
  const put = (f: FigureSpec): void => {
    // A man under the eye is left out, and so are those along the bulwark
    // she looks down from: only the crown of a hat or an arm of theirs would
    // cross the frame's lower edge or its side, a blot on a wide screen.
    const away = Math.hypot(f.foot[0] - deck.eye[0], f.foot[2] - deck.eye[2]);
    if (
      f.foot[1] < deck.eye[1] - 2 &&
      (away < 2.6 || (away < 9 && Math.abs(f.foot[2] - deck.eye[2]) < 1.6))
    )
      return;
    buildFigure(
      way === "flat"
        ? flatSink(solid, lines, f.foot, deck.eye, deck.sun)
        : built,
      f,
    );
  };
  const on = (x: number, z: number): V3 => [x, plan.y(x, z), z];
  const onPoop = (x: number, z: number): V3 => [x, plan.poopY(x, z), z];
  /** The heading from a place to another, degrees (0 to the bow, 90 to starboard). */
  const toward = (from: V3, x: number, z: number): number =>
    (Math.atan2(z - from[2], x - from[0]) * 180) / Math.PI;

  const struck = deck.minute >= BITTS_SHOT;

  // ---- Nelson and Hardy on the walk, toward its forward end ----------------------
  // They walk forward side by side, Nelson on the larboard hand; the shot
  // comes aft through the larboard bitts and between them, a hand's
  // breadth above the planks.
  const wx = plan.walk.fore - 2.0;
  const wz = plan.walk.z;
  const nAt = on(wx, wz - 0.58);
  const hAt = on(wx - 0.12, wz + 0.6);
  if (struck) {
    // Stopped mid-step, each turned to the other.
    put({
      foot: nAt,
      face: 38,
      height: 1.67,
      build: 0.86,
      dress: nelson,
      pose: {
        lean: -2,
        twist: -14,
        head: [-16, -6],
        legL: [14, 4],
        legR: [-8, 2],
        armL: [8, 5, 30, 30],
      },
    });
    put({
      foot: hAt,
      face: -44,
      height: 1.83,
      build: 1.14,
      dress: hardy,
      pose: {
        lean: 5,
        twist: 16,
        head: [20, 14],
        legL: [-6, 2],
        legR: [16, 22],
        armL: [-8, 5, 20],
        armR: [8, 5, 28],
      },
    });
  } else {
    put({
      foot: on(wx - 1.3, wz - 0.55),
      face: 0,
      height: 1.67,
      build: 0.86,
      dress: nelson,
      pose: { ...WALK, armL: [-14, 6, 16], head: [-10, 0] },
    });
    put({
      foot: on(wx - 1.4, wz + 0.6),
      face: 0,
      height: 1.83,
      build: 1.14,
      dress: hardy,
      // (His far arm swings little: a sliver of it past his skirts reads as a hair line.)
      pose: {
        ...WALK,
        legL: [-18, 14],
        legR: [22, 8],
        armL: [-5, 3, 12],
        head: [14, 4],
      },
    });
  }
  const pair: V3 = [wx, 0, wz];

  // ---- The wheel -------------------------------------------------------------------
  // Two men at each wheel, one a side, their hands on its spokes.
  for (const [i, wxs] of plan.wheel.xs.entries())
    for (const side of [1, -1] as const) {
      put({
        foot: on(wxs - 0.16, side * 0.94),
        face: side * -24,
        height: 1.66 + rnd() * 0.08,
        build: 1.02 + rnd() * 0.1,
        // The starboard pair in their blue jackets, the larboard in their shirts.
        dress: helmsman(seaman(rnd), side === 1),
        pose: {
          ...STEER,
          head: [side * 10 + (i === 1 && struck ? side * 14 : 0), -6],
        },
      });
    }
  // The quartermaster cons them from the binnacle; the master beside him.
  const qm = on(plan.binnacle.x - 0.1, plan.binnacle.z + 0.95);
  put({
    foot: qm,
    face: struck ? toward(qm, pair[0], pair[2]) * 0.5 : 4,
    height: 1.7,
    build: 1.05,
    dress: {
      coat: { colour: JACKET, front: SHIRT_CHECK, skirts: "short" },
      legs: { kind: "trousers", colour: CANVAS },
      feet: BLACK,
      hat: { kind: "round", colour: BLACK },
      hair: HAIR[1],
      queue: true,
    },
    pose: { ...EASY, head: [struck ? -18 : 0, -4], armR: [10, 10, 60, 30] },
  });
  const ms = on(plan.walk.aft + 0.45, -1.75);
  put({
    foot: ms,
    face: struck ? toward(ms, pair[0], pair[2]) : 8,
    height: 1.8,
    build: 1.2,
    dress: master("#b9a274"),
    pose: { ...BEHIND, head: [struck ? -8 : 0, 0] },
  });

  // ---- The officers of the deck ---------------------------------------------------
  // The officer of the watch at the poop's breast rail, over the wheel.
  const lt = onPoop(plan.overhangX - 0.42, -1.9);
  put({
    foot: lt,
    face: toward(lt, pair[0], pair[2]),
    height: 1.74,
    dress: lieutenant(HAIR[0]),
    pose: struck
      ? {
          lean: 14,
          legL: [8, 4],
          legR: [-6, 0],
          armL: [34, 12, 36],
          armR: [34, 12, 36],
          head: [0, 14],
        }
      : EASY,
  });
  const mid = on(plan.ladderFootX + 0.55, -3.3);
  put({
    foot: mid,
    face: toward(mid, pair[0], pair[2]) + 10,
    height: 1.56,
    build: 0.86,
    dress: midshipman(HAIR[3]),
    pose: { ...EASY, head: [-10, 0] },
  });

  // ---- The guns' crews, waiting ------------------------------------------------------
  // She cannot bring a gun to bear yet: the crews stand and crouch by the
  // 12-pounders, the larboard side's the fuller.
  for (const gx of plan.guns.xs) {
    for (const side of [-1, 1] as const) {
      const h = plan.half(gx);
      const men: readonly (readonly [
        number,
        number,
        "stand" | "crouch" | "staff",
      ])[] =
        side === -1
          ? [
              [-0.95, 0.95, "staff"],
              [0.9, 1.15, "crouch"],
              [-1.05, 1.9, "stand"],
            ]
          : [
              [-0.9, 1.0, "crouch"],
              [0.92, 1.05, "crouch"],
            ];
      for (const [dx, inb, how] of men) {
        const at = on(gx + dx + (rnd() - 0.5) * 0.2, side * (h - inb));
        const look = struck && rnd() < 0.6;
        // Those nearest the bitts duck from the splinters, turned from them.
        const flinch =
          struck &&
          Math.hypot(at[0] - plan.bitts.x, at[2] + plan.bitts.z) < 4.2;
        const turned = (rnd() - 0.5) * 70;
        const face = flinch
          ? toward(at, plan.bitts.x, -plan.bitts.z) + 180 + turned
          : look
            ? toward(at, pair[0], pair[2])
            : side * 90 + (dx > 0 ? -1 : 1) * side * (25 + rnd() * 30);
        put({
          foot: at,
          face,
          height: 1.6 + rnd() * 0.12,
          build: 0.96 + rnd() * 0.16,
          dress: seaman(rnd, how === "staff" ? "staff" : undefined),
          pose: flinch
            ? { ...FLINCH, twist: turned * 0.2 }
            : how === "crouch"
              ? { ...CROUCH, head: [look ? 0 : (rnd() - 0.5) * 40, -14] }
              : how === "staff"
                ? { ...EASY, armR: [26, 10, 58], head: [(rnd() - 0.5) * 50, 0] }
                : {
                    ...[BEHIND, FOLDED, EASY][Math.floor(rnd() * 3)],
                    twist: (rnd() - 0.5) * 20,
                    head: [(rnd() - 0.5) * 40, 0],
                  },
        });
      }
    }
  }

  // ---- The marines ------------------------------------------------------------------
  const marineAt = (foot: V3, face: number): void =>
    put({
      foot,
      face,
      height: 1.62 + rnd() * 0.1,
      dress: marine(HAIR[Math.floor(rnd() * HAIR.length)]),
      pose: { ...SHOULDER_ARMS, head: [(rnd() - 0.5) * 30, 0] },
    });
  if (deck.minute < MARINES_DISPERSED) {
    // Drawn up on the poop in two ranks, their captain before them.
    for (const dx of [-3.3, -4.2])
      for (let i = 0; i < 7; i++)
        marineAt(onPoop(plan.breakX + dx, -2.7 + i * 0.9), (rnd() - 0.5) * 6);
    put({
      foot: onPoop(plan.breakX - 2.0, -0.6),
      face: 170,
      height: 1.78,
      build: 1.12,
      dress: marineOfficer(HAIR[2]),
      pose: EASY,
    });
  } else {
    // Dispersed (12.44): along the quarterdeck's bulwarks, at the hammocks,
    // their muskets shouldered.
    const bulwark: readonly (readonly [number, 1 | -1])[] = [
      [plan.walk.aft + 2.6, -1],
      [plan.walk.aft + 5.9, -1],
      [plan.walk.aft + 0.9, 1],
      [plan.walk.aft + 5.2, 1],
    ];
    for (const [x, side] of bulwark)
      marineAt(
        on(x, side * (plan.half(x) - 0.55)),
        side * 90 + (rnd() - 0.5) * 24,
      );
    // On the poop: a few left of the ranks, spread along its sides; their captain.
    const poopMen: readonly (readonly [number, number, number])[] = [
      [plan.breakX - 1.6, -3.3, -80],
      [plan.breakX - 4.4, -3.5, -96],
      [plan.breakX - 2.8, 3.4, 84],
      [plan.breakX - 6.2, 3.2, 100],
      [plan.breakX - 7.6, -3.0, -70],
    ];
    for (const [x, z, face] of poopMen)
      marineAt(onPoop(x, z), face + (rnd() - 0.5) * 20);
    put({
      foot: onPoop(plan.breakX - 3.4, -0.9),
      face: -150,
      height: 1.78,
      build: 1.12,
      dress: marineOfficer(HAIR[2]),
      pose: { ...EASY, armR: [30, 30, 50], head: [20, 0] },
    });
  }

  // ---- The signal lieutenant and his people, on the poop ---------------------------
  const pasco = onPoop(plan.overhangX - 0.45, 1.5);
  put({
    foot: pasco,
    face: struck ? toward(pasco, pair[0], pair[2]) : 0,
    height: 1.72,
    dress: { ...lieutenant(HAIR[1]), carry: struck ? undefined : "glass" },
    pose: struck
      ? {
          lean: 10,
          legL: [6, 4],
          legR: [-4, 0],
          armL: [30, 8, 40],
          armR: [30, 8, 40],
          head: [0, 16],
        }
      : { ...EASY, armR: [70, 20, 110, 30], head: [0, -4] },
  });
  for (const [x, z, face] of [
    [plan.breakX - 9.2, 0.9, 150],
    [plan.breakX - 9.6, -0.7, -160],
  ] as const)
    put({
      foot: onPoop(x, z),
      face,
      height: 1.58 + rnd() * 0.1,
      build: 0.92,
      dress: rnd() < 0.5 ? midshipman(HAIR[0]) : seaman(rnd),
      pose: { ...EASY, lean: 8, armL: [40, 8, 40], armR: [36, 8, 44] },
    });
}
