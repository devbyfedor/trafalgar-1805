// Scene 3's join with scene 2: scene 2's last frame, read from its own code
// (src/scenes/02-road/fleets.ts, DAWN), against the research's positions
// (docs/research/scene-03/positions-british.md and positions-allied.md),
// with the end tied at two pairs: the Victory against the Bucentaure and the
// Royal Sovereign against the Santa Ana (continuity.md C13). Every ship keeps
// her own glyph.
// Prints the numbers behind docs/research/scene-03/continuity.md. Reads
// only; changes nothing.
//
// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --import ./scripts/research/lib/site-imports.mjs scripts/research/scene3-join.ts
import {
  type Berth,
  BRITISH,
  COMBINED,
  DAWN,
  type Ship,
  VICTORY_AT_DAWN,
} from "../../src/scenes/02-road/fleets.ts";

type P = readonly [number, number];
const DEG = Math.PI / 180;

/** The frame of positions-british.md: nm east and north of the Victory's place in scene 2's last frame. */
const LON0 = VICTORY_AT_DAWN.lon;
const LAT0 = VICTORY_AT_DAWN.lat;
/** Nm per degree of longitude here (1′ = 0.807 nm, as both notes). */
const K = 60 * Math.cos(36.14 * DEG);
const bf = (b: { lon: number; lat: number }): P => [
  (b.lon - LON0) * K,
  (b.lat - LAT0) * 60,
];
const ll = ([x, y]: P): P => [LON0 + x / K, LAT0 + y / 60];
/** The frame of positions-allied.md: O = 36°09.0′ N 6°14.0′ W. */
const O: P = bf({ lon: -(6 + 14 / 60), lat: 36 + 9 / 60 });
const toAF = ([x, y]: P): P => [x - O[0], y - O[1]];
const fromAF = ([x, y]: P): P => [x + O[0], y + O[1]];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const len = (a: P) => Math.hypot(a[0], a[1]);
const brg = (a: P) => (Math.atan2(a[0], a[1]) / DEG + 360) % 360;
const along = (a: P, deg: number) =>
  a[0] * Math.sin(deg * DEG) + a[1] * Math.cos(deg * DEG);
const rot = ([x, y]: P, deg: number, s: number): P => {
  const c = Math.cos(deg * DEG);
  const n = Math.sin(deg * DEG);
  return [s * (x * c + y * n), s * (-x * n + y * c)];
};
const f2 = (v: number) => v.toFixed(2);
const pt = (a: P) => `(${f2(a[0])}, ${f2(a[1])})`;
const dm = (v: number) => {
  const a = Math.abs(v);
  return `${Math.floor(a)}°${((a % 1) * 60).toFixed(1).padStart(4, "0")}′`;
};
const pos = (a: P) => {
  const [lon, lat] = ll(a);
  return `${dm(lat)} N ${dm(lon)} W`;
};
const hm = (h: number) =>
  `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;

/**
 * The story's clock: fleet time, the middle of the British logs (signals.md
 * C1; the allied journals within about 10 minutes of it). Scene 3's first
 * frame is scene 2's last, at 6.00 (the owner's answer of 18 November 2026 to
 * continuity.check.md F1: its ships stand at their first-light places, and
 * its sun, drawn about 4° up, is held until the computed sun reaches it at
 * about 6.50; continuity.md C1a), the scene's end just before "England
 * expects", and Tizard's frame at the first allied gun.
 */
const T0 = 6;
const TS = 11 + 40 / 60;
const TE = 12;

// --- Scene 2's last frame ---------------------------------------------------
const placed = (s: Ship): Berth => {
  const b = DAWN.get(s);
  if (!b) throw new Error(`no dawn berth for ${s.name}`);
  return b;
};
const at = new Map<Ship, P>();
for (const s of [...BRITISH, ...COMBINED])
  if (DAWN.has(s)) at.set(s, bf(placed(s)));
const P0 = (s: Ship): P => at.get(s) ?? [Number.NaN, Number.NaN];
const find = (side: Ship["side"], name: string): Ship => {
  const s = [...BRITISH, ...COMBINED].find(
    (x) => x.side === side && x.name === name && DAWN.has(x),
  );
  if (!s) throw new Error(`no ship ${side}:${name}`);
  return s;
};
const isLine = (s: Ship) => s.group !== "frigates";
const lineB = BRITISH.filter((s) => DAWN.has(s) && isLine(s));
const lineA = COMBINED.filter((s) => DAWN.has(s) && isLine(s));

// --- The research's end frame ------------------------------------------------
/** positions-allied.md C19: offsets from the Bucentaure at 11.40 allied (about 11.00 V), nm. */
const ALLIED_END: Record<string, P> = {
  Neptuno: [-0.28, 0.86],
  Scipion: [-0.25, 0.78],
  Intrépide: [-0.22, 0.7],
  Formidable: [-0.19, 0.62],
  Rayo: [-0.08, 0.57],
  "Duguay-Trouin": [-0.06, 0.48],
  "Mont-Blanc": [-0.15, 0.42],
  "San Francisco de Asís": [-0.04, 0.33],
  "San Agustín": [0.02, 0.24],
  Héros: [-0.07, 0.14],
  "Santísima Trinidad": [-0.02, 0.08],
  Bucentaure: [0, 0],
  Redoutable: [0, -0.06],
  Neptune: [0.16, -0.06],
  "San Leandro": [0.19, -0.13],
  "San Justo": [0.22, -0.02],
  Indomptable: [0.24, -0.3],
  "Santa Ana": [0.2, -0.5],
  Fougueux: [0.16, -0.66],
  Monarca: [0.13, -0.76],
  Pluton: [0.09, -0.86],
  Algésiras: [0, -1.05],
  Bahama: [0.12, -1.22],
  Aigle: [-0.08, -1.25],
  Swiftsure: [-0.12, -1.34],
  Montañés: [0.12, -1.32],
  Argonaute: [-0.17, -1.42],
  Argonauta: [0.06, -1.48],
  "San Ildefonso": [-0.22, -1.48],
  Achille: [-0.27, -1.55],
  "Príncipe de Asturias": [-0.33, -1.62],
  Berwick: [-0.4, -1.68],
  "San Juan Nepomuceno": [-0.48, -1.74],
  Cornélie: [0.3, 0.62],
  Furet: [0.38, 0.1],
  Hortense: [0.42, 0],
  Rhin: [0.55, -0.4],
  Hermione: [0.4, -1.05],
  Argus: [0.15, -1.5],
  Thémis: [0.15, -1.65],
};
/** positions-british.md C20 and C32: offsets from the Victory at the end frame, nm. */
const BRITISH_END: Record<string, P> = {
  Victory: [0, 0],
  Téméraire: [-0.09, -0.08],
  Neptune: [-0.2, -0.11],
  Conqueror: [-0.33, -0.15],
  Leviathan: [-0.45, -0.22],
  Britannia: [-0.82, -0.35],
  Ajax: [-1.22, -0.51],
  Orion: [-1.39, -0.6],
  Agamemnon: [-2.22, -0.92],
  Minotaur: [-2.85, -1.21],
  Spartiate: [-3.31, -1.41],
  "Royal Sovereign": [0.1, -0.8],
  Belleisle: [0.04, -0.99],
  Mars: [-0.09, -1.07],
  Tonnant: [-0.2, -1.16],
  Bellerophon: [-0.36, -1.23],
  Colossus: [-0.56, -1.29],
  Achille: [-0.74, -1.29],
  Revenge: [-0.92, -1.38],
  Prince: [-1.54, -0.97],
  Polyphemus: [-2.15, -1.62],
  Swiftsure: [-2.24, -1.55],
  Dreadnought: [-2.17, -1.68],
  Thunderer: [-2.0, -1.72],
  Defiance: [-2.6, -1.85],
  Defence: [-3.3, -0.9],
  Africa: [0, 1.6],
  Euryalus: [-0.2, 0.11],
  Sirius: [-1.9, 1.2],
  Naiad: [-4.85, 0.4],
  Phoebe: [-1.8, 0.5],
};
/** Tizard's plan (C20): the Bucentaure from the Victory at the end frame. */
const TIZARD_BUC: P = [1.15, 0.24];
/** Tizard's plan (C20, as the check measured it): the Santa Ana from the Victory. */
const TIZARD_SA: P = [0.97, -0.96];
/**
 * The second tie (the owner's answer to continuity.check.md F2: Nelson's
 * column onto the Bucentaure, Collingwood's onto the Santa Ana). Tizard's
 * three relations are kept (the Victory to the Bucentaure, the Royal
 * Sovereign to the Santa Ana, the leaders to each other), so the Santa Ana
 * lies where Tizard has her from the Bucentaure. The allied note's shape is
 * kept north of the Bucentaure; between her and the Santa Ana it is
 * stretched in proportion to each ship's distance south (the five ships out
 * of station to leeward there, positions-allied.md C14); from the Santa Ana
 * south it is moved whole.
 */
const SA_SHIFT: P = sub(sub(TIZARD_SA, TIZARD_BUC), ALLIED_END["Santa Ana"]);
const tied = (o: P): P => {
  const ySA = ALLIED_END["Santa Ana"][1];
  const k = o[1] >= 0 ? 0 : Math.min(1, o[1] / ySA);
  return add(o, [SA_SHIFT[0] * k, SA_SHIFT[1] * k]);
};

// --- Where the Bucentaure ends: the three readings ---------------------------
const buc = find("combined", "Bucentaure");
const vic = find("british", "Victory");
const rsov = find("british", "Royal Sovereign");
const buc0 = P0(buc);
/** The chosen drift: south before the wear, east in it, north after it. */
const DRIFT = {
  southKn: 0.26, // positions-allied.md C19: 0.58 nm in 2.25 h before the wear
  wearAt: 8.25, // 8.15 by the allied clocks, which run on fleet time (C5)
  wearEnd: 8.75, // 8.45
  wearEast: 0.15, // C10: a short run east before the wind
  northKn: 0.5, // rusi1913 p. 1508: north at half a knot or a little more
  setKn: 0.1, // C10: a leeward set to the east "throughout", from 6.00
};
function bucAt(t: number): P {
  const d = DRIFT;
  const pre = Math.min(t, d.wearAt) - T0;
  const inWear = Math.max(0, Math.min(t, d.wearEnd) - d.wearAt);
  const post = Math.max(0, t - d.wearEnd);
  return [
    buc0[0] +
      (d.wearEast * inWear) / (d.wearEnd - d.wearAt) +
      d.setKn * (t - T0),
    buc0[1] - d.southKn * pre + d.northKn * post,
  ];
}
const READINGS: { key: string; what: string; end: P }[] = [
  {
    key: "A",
    what: "the allied note's ruling (C19: hardly moved)",
    end: fromAF([0.6, 0.4]),
  },
  {
    key: "B",
    what: "the British note's default (C16: north half a knot from the wear)",
    end: [11.86, 3.6],
  },
  {
    key: "C",
    what: "chosen here (south 0.26 kn to the wear, north 0.5 kn after it, a set of 0.1 kn east throughout)",
    end: bucAt(TE),
  },
];

console.log("# Scene 3's join with scene 2: the numbers\n");
console.log(
  `Frame: nm east and north of the Victory in scene 2's last frame, ${pos([0, 0])}; the allied note's O at ${pt(O)}. Story clock: fleet time; scene 3's first frame ${hm(T0)}, its end ${hm(TS)}, Tizard's frame ${hm(TE)}.\n`,
);

// 1. Scene 2's last frame.
console.log(
  "## 1. Scene 2's last frame (DAWN; 06:36 in its code, no hour shown)\n",
);
console.log(
  `Berths: ${at.size} (British ${BRITISH.filter((s) => at.has(s)).length}, combined ${COMBINED.filter((s) => at.has(s)).length}); ships of the line ${lineB.length} + ${lineA.length}.`,
);
const groups = new Map<string, Ship[]>();
for (const s of at.keys()) {
  const g = `${s.side}:${s.group}`;
  groups.set(g, [...(groups.get(g) ?? []), s]);
}
for (const [g, ss] of groups) {
  const ps = ss.map(P0);
  const cx = ps.reduce((a, p) => a + p[0], 0) / ps.length;
  const cy = ps.reduce((a, p) => a + p[1], 0) / ps.length;
  const ys = ps.map((p) => p[1]);
  const xs = ps.map((p) => p[0]);
  const hs = ss.map((s) => placed(s).heading);
  console.log(
    `- ${g}: ${ss.length} ships, centre ${pt([cx, cy])} (${pos([cx, cy])}); x ${f2(Math.min(...xs))}..${f2(Math.max(...xs))}, y ${f2(Math.min(...ys))}..${f2(Math.max(...ys))} (${f2(Math.max(...ys) - Math.min(...ys))} nm N–S); hulls ${Math.min(...hs).toFixed(0)}°–${Math.max(...hs).toFixed(0)}°`,
  );
}
console.log(
  `- Victory ${pos(P0(vic))}; Royal Sovereign ${pt(P0(rsov))} = ${f2(len(P0(rsov)))} nm at ${brg(P0(rsov)).toFixed(0)}°; Bucentaure ${pt(buc0)} = AF ${pt(toAF(buc0))}, ${pos(buc0)}.`,
);
const allYs = lineA.map((s) => P0(s)[1]);
console.log(
  `- The 33 from north to south: ${f2(Math.max(...allYs) - Math.min(...allYs))} nm; the allied note's line at the end: ${f2(Math.max(...lineA.map((s) => ALLIED_END[s.name][1])) - Math.min(...lineA.map((s) => ALLIED_END[s.name][1])))} nm; with the second tie: ${f2(Math.max(...lineA.map((s) => tied(ALLIED_END[s.name])[1])) - Math.min(...lineA.map((s) => tied(ALLIED_END[s.name])[1])))} nm (the Santa Ana moved ${pt(SA_SHIFT)}, ${f2(len(SA_SHIFT))} nm).`,
);
const byY = (ss: Ship[], y: (s: Ship) => number) =>
  [...ss].sort((a, b) => y(b) - y(a));
const resY = (s: Ship) => tied(ALLIED_END[s.name])[1];
console.log(
  `- Scene 2's order, north to south: ${byY(lineA, (s) => P0(s)[1])
    .map((s) => s.name)
    .join(", ")}.`,
);
console.log(
  `- The research's order at the end, with the second tie (the same before and after the wear, C19): ${byY(
    lineA,
    resY,
  )
    .map((s) => s.name)
    .join(", ")}.`,
);
function inversions(
  ss: Ship[],
  a: (s: Ship) => number,
  b: (s: Ship) => number,
) {
  let n = 0;
  for (let i = 0; i < ss.length; i++)
    for (let j = i + 1; j < ss.length; j++)
      if ((a(ss[i]) - a(ss[j])) * (b(ss[i]) - b(ss[j])) < 0) n++;
  return n;
}
console.log(
  `- Pairs of the 33 whose north–south order differs: ${inversions(lineA, (s) => P0(s)[1], resY)} of ${(33 * 32) / 2}.`,
);
const main = lineA.filter((s) => s.group === "main");
const grav = lineA.filter((s) => s.group === "gravina");
const mx = (ss: Ship[]) => ss.reduce((a, s) => a + P0(s)[0], 0) / ss.length;
console.log(
  `- Gravina's squadron: ${f2(mx(main) - mx(grav))} nm west of the main body, y ${f2(Math.min(...grav.map((s) => P0(s)[1])))}..${f2(Math.max(...grav.map((s) => P0(s)[1])))} against the main body's ${f2(Math.min(...main.map((s) => P0(s)[1])))}..${f2(Math.max(...main.map((s) => P0(s)[1])))}.\n`,
);

// 2. The end frame in one frame.
console.log(
  "## 2. The end frame: the Victory on the Bucentaure, the Royal Sovereign on the Santa Ana\n",
);
const cape: P = bf({ lon: -(6 + 2.1 / 60), lat: 36 + 10.9 / 60 });
const cadiz: P = bf({ lon: -(6 + 19 / 60), lat: 36 + 31.7 / 60 });
/** The Victory's logged hull headings (C1; on fleet time, signals.md C4, C6), true, and the base run at the logged speeds (to the hour ending 11 V, about 11.30 fleet). */
const LEGS: { from: number; to: number; deg: number; kn: number }[] = [
  { from: T0, to: 6 + 50 / 60, deg: 46.5, kn: 3 },
  { from: 6 + 50 / 60, to: 11.5, deg: 57.75, kn: 3 },
  { from: 11.5, to: TE, deg: 57.75, kn: 2.5 },
];
function baseAt(t: number): P {
  let p: P = [0, 0];
  for (const l of LEGS) {
    const dt = Math.max(0, Math.min(t, l.to) - l.from);
    p = add(p, [
      Math.sin(l.deg * DEG) * l.kn * dt,
      Math.cos(l.deg * DEG) * l.kn * dt,
    ]);
  }
  return p;
}
const baseEnd = baseAt(TE);
/** The Royal Sovereign's offset from the Victory: scene 2's, then 1.2 nm south at 10.00 (positions-british.md C8; her morning hours on fleet time, continuity.md C2), then Tizard's. */
const R0 = sub(P0(rsov), P0(vic));
const R10: P = [0, -1.2];
const T10 = 10;
const RE: P = BRITISH_END["Royal Sovereign"];
const R = (t: number): P => {
  if (t <= T10) {
    const k = (t - T0) / (T10 - T0);
    return add(R0, [(R10[0] - R0[0]) * k, (R10[1] - R0[1]) * k]);
  }
  const k = (t - T10) / (TE - T10);
  return add(R10, [(RE[0] - R10[0]) * k, (RE[1] - R10[1]) * k]);
};
const allied = (name: string) => tied(ALLIED_END[name]);
for (const r of READINGS) {
  const E = sub(r.end, TIZARD_BUC);
  const theta = brg(E) - brg(baseEnd);
  const s = len(E) / len(baseEnd);
  const run = len(E);
  const capeV = sub(cape, r.end);
  const cadizV = sub(cadiz, r.end);
  console.log(`### ${r.key}: ${r.what}\n`);
  console.log(
    `- Bucentaure ${pt(r.end)} = AF ${pt(toAF(r.end))}, ${pos(r.end)}; ${f2(len(sub(r.end, buc0)))} nm from her place in scene 2's last frame, on ${brg(sub(r.end, buc0)).toFixed(0)}°.`,
  );
  console.log(
    `- Cape Trafalgar from her ${brg(capeV).toFixed(0)}° true (${((brg(capeV) + 21) % 360).toFixed(0)}° by compass; ESE is 112.5°), ${f2(len(capeV))} nm (${(len(capeV) / 3).toFixed(1)} leagues); Cádiz light ${brg(cadizV).toFixed(0)}°, ${f2(len(cadizV))} nm (${(len(cadizV) / 3).toFixed(1)} leagues).`,
  );
  console.log(
    `- Victory ${pt(E)}, ${pos(E)}: ${f2(run)} nm from ${hm(T0)} on ${brg(E).toFixed(1)}°, ${f2(run / (TE - T0))} kn made good; the track against the hull's 057.75° (E by N): ${(brg(E) - 57.75).toFixed(1)}°; the C16 transform θ ${theta.toFixed(1)}°, s ${s.toFixed(3)}.`,
  );
  if (r.key === "C") {
    console.log(
      "\n  Waypoints (fleet time; the Victory by the C16 transform from scene 3's first frame; the Bucentaure by the drift; the Royal Sovereign by her offset R(t); the Santa Ana by the Bucentaure and her tied offset, which holds from about 11.00):\n",
    );
    for (const t of [
      T0,
      6 + 50 / 60,
      7,
      8,
      8.25,
      8.75,
      9,
      10,
      10.5,
      11,
      11.5,
      TS,
      TE,
    ]) {
      const v = rot(baseAt(t), theta, s);
      const b = bucAt(t);
      const rs = add(v, R(t));
      const vb = sub(b, v);
      const sa = add(b, allied("Santa Ana"));
      const late =
        t >= 11
          ? `; Santa Ana ${pt(sa)}, from the Royal Sovereign ${brg(sub(sa, rs)).toFixed(0)}° ${f2(len(sub(sa, rs)))} nm`
          : "";
      console.log(
        `  - ${hm(t)}. Victory ${pt(v)} ${pos(v)}; Bucentaure ${pt(b)} ${pos(b)}, from the Victory ${brg(vb).toFixed(0)}° ${f2(len(vb))} nm; Royal Sovereign ${pt(rs)}, ${brg(R(t)).toFixed(0)}° ${f2(len(R(t)))} nm from the Victory${late}.`,
      );
    }
    const rsRun = sub(add(E, RE), P0(rsov));
    console.log(
      `\n  - The Royal Sovereign's run: ${f2(len(rsRun))} nm on ${brg(rsRun).toFixed(0)}°, ${f2(len(rsRun) / (TE - T0))} kn.`,
    );
    // What lies ahead of the Royal Sovereign at the end, without and with the second tie.
    const shapes: [string, (n: string) => P][] = [
      ["the allied note's shape (one tie)", (n) => ALLIED_END[n]],
      ["with the second tie", allied],
    ];
    for (const [label, off] of shapes) {
      const rs = add(E, RE);
      const near = lineA
        .map((x) => {
          const d = sub(add(r.end, off(x.name)), rs);
          return { n: x.name, d: len(d), b: brg(d) };
        })
        .sort((a, b) => a.d - b.d)
        .slice(0, 4);
      const sa = sub(add(r.end, off("Santa Ana")), rs);
      console.log(
        `  - At 12.00, ${label}: the Santa Ana from the Royal Sovereign ${brg(sa).toFixed(0)}° ${f2(len(sa))} nm; nearest to her ${near.map((x) => `${x.n} ${x.b.toFixed(0)}° ${f2(x.d)}`).join(", ")}.`,
      );
    }
    const ret = rot(baseAt(TE), theta, s);
    console.log(
      `  - The hull and the track: the remedy capped at a third of the difference, ${(57.75 + (brg(ret) - 57.75) / 3).toFixed(1)}° (East is 069°).`,
    );
  }
  console.log("");
}

// 3. The ships' moves from scene 2's last frame to the end frame.
const C = READINGS[2];
const vicEnd = sub(C.end, TIZARD_BUC);
const endOf = (s: Ship): P =>
  s.side === "combined"
    ? add(C.end, allied(s.name))
    : add(vicEnd, BRITISH_END[s.name]);
function report(label: string, ss: Ship[], hours: number[]) {
  const d = ss.map((s) => len(sub(endOf(s), P0(s))));
  const inv = inversions(
    ss,
    (s) => P0(s)[1],
    (s) => endOf(s)[1],
  );
  const mean = d.reduce((a, v) => a + v, 0) / d.length;
  const worst = ss[d.indexOf(Math.max(...d))];
  const sp = hours
    .map(
      (h) =>
        `to ${hm(h)} ${f2(Math.max(...d) / (h - T0))} max, ${f2(mean / (h - T0))} mean kn`,
    )
    .join("; ");
  console.log(
    `- ${label}: largest move ${f2(Math.max(...d))} nm (${worst.name}), mean ${f2(mean)}; ${d.filter((v) => v >= 3).length} of ${ss.length} move 3 nm or more; north–south order changes ${inv} of ${(ss.length * (ss.length - 1)) / 2}; ${sp}.`,
  );
}
console.log(
  "## 3. The moves from scene 2's last frame to Tizard's frame (reading C, the second tie; every ship on her own glyph)\n",
);
report("Allied 33", lineA, [10, TS]);
console.log("\n  Each allied ship (scene 2 → the end, nm):\n");
for (const s of byY(lineA, (x) => endOf(x)[1]))
  console.log(
    `  - ${s.name}${s.group === "gravina" ? " (Gravina's)" : ""}: ${pt(P0(s))} → ${pt(endOf(s))}, ${f2(len(sub(endOf(s), P0(s))))} nm`,
  );

// The closing-up against the allied note's speeds (C10), relative to the Bucentaure.
{
  const pre = DRIFT.wearAt - T0;
  const post = TS - DRIFT.wearEnd;
  // Before the wear: heads about 180°, 0 (hove-to) to 0.5 kn; the Bucentaure 0.26 south.
  // After it: heads about 350°, 0 to 0.3 kn (centre and rear) or up to 0.8 (van); the Bucentaure 0.5 north.
  const nPre = DRIFT.southKn * pre;
  const nPost = Math.max(0, 0.8 - DRIFT.northKn) * post;
  const sPre = (0.5 - DRIFT.southKn) * pre;
  const sPost = DRIFT.northKn * post;
  const northMax = nPre + nPost;
  const southMax = sPre + sPost;
  console.log(
    `\n  The closing-up relative to the Bucentaure, 6.00 to 11.40 (the allied note's upper speeds, C10): at most ${f2(northMax)} nm north (${f2(nPre)} before the wear, ${f2(nPost)} after it, the van only) and ${f2(southMax)} nm south (${f2(sPre)} before, ${f2(sPost)} after, hove-to).\n`,
  );
  const need = lineA
    .filter((s) => s !== buc)
    .map((s) => {
      const rel0 = sub(P0(s), buc0);
      const rel1 = allied(s.name);
      const dy = rel1[1] - rel0[1];
      const cap = dy < 0 ? southMax : northMax;
      return { s, dy, ratio: Math.abs(dy) / cap };
    });
  const over = need
    .filter((x) => x.ratio > 1)
    .sort((a, b) => b.ratio - a.ratio);
  console.log(
    `  - ${over.length} of 32 need more than that: ${over.map((x) => `${x.s.name} ${f2(x.dy)} nm (${x.ratio.toFixed(1)}×)`).join(", ")}.`,
  );
  const south = over.filter((x) => x.dy < 0).length;
  console.log(
    `  - Of these, ${south} must come south relative to the Bucentaure (the north end of scene 2's line) and ${over.length - south} north (the south end).`,
  );
}

console.log("");
const lineB26 = lineB.filter((s) => s.name !== "Africa");
report("British 26 (the 27 of the line less the Africa)", lineB26, [10, TS]);
console.log(
  "\n  Offsets from the column's leader (the British note's C33 rule), each on her own glyph:\n",
);
{
  const dd: number[] = [];
  const track = brg(vicEnd);
  for (const s of lineB26) {
    const lead = s.group === "collingwood" ? rsov : vic;
    if (s === lead) continue;
    const o0 = sub(P0(s), P0(lead));
    const o1 = sub(BRITISH_END[s.name], BRITISH_END[lead.name]);
    const dv = sub(o1, o0);
    dd.push(len(dv));
    console.log(
      `  - ${s.name} (${s.group === "collingwood" ? "lee, against the Royal Sovereign" : "weather, against the Victory"}): ${pt(o0)} → ${pt(o1)}, ${f2(len(dv))} nm, along the track ${f2(along(dv, track))} (${f2(along(dv, track) / (TE - T0))} kn against her leader)`,
    );
  }
  console.log(
    `\n  - Mean change of offset ${f2(dd.reduce((a, v) => a + v, 0) / dd.length)} nm over the ${dd.length} ships that follow a leader.`,
  );
}

// 4. Frigates, small craft and the Africa.
console.log("\n## 4. Frigates, small craft and the Africa (reading C)\n");
for (const n of ["Euryalus", "Sirius", "Phoebe", "Naiad", "Africa"]) {
  const s = find("british", n);
  const v = sub(endOf(s), P0(s));
  console.log(
    `- ${n}: ${pt(P0(s))} → ${pt(endOf(s))}, ${f2(len(v))} nm on ${brg(v).toFixed(0)}°, ${f2(len(v) / (TE - T0))} kn; hull in scene 2 ${placed(s).heading.toFixed(0)}°`,
  );
}
{
  const eu = P0(find("british", "Euryalus"));
  for (const t of [7.75, 8]) {
    const v = rot(
      baseAt(t),
      brg(vicEnd) - brg(baseEnd),
      len(vicEnd) / len(baseEnd),
    );
    console.log(
      `- The Euryalus to the Victory's quarter by ${hm(t)} (the captains' signals 7.40–8.05, signals.md C9): ${f2(len(sub(v, eu)))} nm in ${f2(t - T0)} h, ${f2(len(sub(v, eu)) / (t - T0))} kn`,
    );
  }
}
for (const n of ["Pickle", "Entreprenante"]) {
  const s = find("british", n);
  console.log(
    `- ${n}: in scene 2 ${pt(sub(P0(s), P0(vic)))} from the Victory, hull ${placed(s).heading.toFixed(0)}°; no end place in the research (C32: with the fleet).`,
  );
}
for (const s of COMBINED.filter((x) => x.group === "frigates" && DAWN.has(x)))
  console.log(
    `- ${s.name}: ${pt(P0(s))} → ${pt(endOf(s))}, ${f2(len(sub(endOf(s), P0(s))))} nm, ${f2(len(sub(endOf(s), P0(s))) / (TE - T0))} kn`,
  );
