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
  BRITISH,
  COMBINED,
  DAWN,
  type Ship,
} from "../../src/scenes/02-road/fleets.ts";
import {
  ALLIED_END,
  ALLIED_HOURS,
  ALLIED_WAYS,
  add,
  allied,
  alliedPlan,
  alliedShare,
  along,
  BRITISH_END,
  BRITISH_WAYS,
  baseAt,
  baseEnd,
  berths,
  bf,
  brg,
  buc,
  buc0,
  bucAt,
  DRIFT,
  endOf,
  find,
  fromAF,
  has,
  isVan,
  len,
  lineA,
  lineB,
  ll,
  O,
  type P,
  P0,
  PICKLE_LIES_TO,
  placed,
  R,
  RE,
  rot,
  rsov,
  rsovAt,
  SA_SHIFT,
  sub,
  T0,
  TE,
  TIZARD_BUC,
  TS,
  tied,
  toAF,
  vic,
  vicAt,
} from "./lib/scene3-join-data.ts";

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

// --- Where the Bucentaure ends: the three readings ---------------------------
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
  `Berths: ${berths} (British ${BRITISH.filter((s) => has(s)).length}, combined ${COMBINED.filter((s) => has(s)).length}); ships of the line ${lineB.length} + ${lineA.length}.`,
);
const groups = new Map<string, Ship[]>();
for (const s of DAWN.keys()) {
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

// The closing-up against the allied note's speeds (C10), relative to the
// Bucentaure, each ship's allowance from her own end group (the final check's
// G3), and her schedule by the rule (G4).
{
  const plans = lineA
    .filter((s) => s !== buc)
    .map((s) => ({ s, p: alliedPlan(s) }));
  const south = plans.find((x) => x.p.dy < 0)?.p;
  const northVan = plans.find((x) => x.p.dy > 0 && isVan(x.s.name))?.p;
  const northRest = plans.find((x) => x.p.dy > 0 && !isVan(x.s.name))?.p;
  console.log(
    `
  The closing-up relative to the Bucentaure, 6.00 to 11.40 (the allied note's upper speeds, C10; each ship's allowance from her own end group): a ship that must come south at most ${f2((south?.capPre ?? 0) + (south?.capPost ?? 0))} nm (${f2(south?.capPre ?? 0)} before the wear, ${f2(south?.capPost ?? 0)} after it, lying to); one that must come north ${f2((northVan?.capPre ?? 0) + (northVan?.capPost ?? 0))} nm if she ends in the van (${f2(northVan?.capPre ?? 0)} before the wear lying to, ${f2(northVan?.capPost ?? 0)} after it) and ${f2((northRest?.capPre ?? 0) + (northRest?.capPost ?? 0))} nm if in the centre or rear (the note gives them 0 to 0.3 kn north, under the Bucentaure's half knot).
`,
  );
  const over = plans
    .filter((x) => x.p.ratio > 1)
    .sort((a, b) => b.p.ratio - a.p.ratio);
  console.log(
    `  - ${over.length} of 32 need more than that: ${over.map((x) => `${x.s.name} ${f2(x.p.dy)} nm (${x.p.ratio.toFixed(1)}×)`).join(", ")}.`,
  );
  const nSouth = over.filter((x) => x.p.dy < 0).length;
  console.log(
    `  - Of these, ${nSouth} must come south relative to the Bucentaure (the north end of scene 2's line) and ${over.length - nSouth} north (the south end).`,
  );
  const kn = (v: number) =>
    `${Math.abs(v).toFixed(2)} kn ${v >= 0 ? "north" : "south"}`;
  const fast = plans
    .filter((x) => Math.abs(x.p.knPre) > 0.8 || Math.abs(x.p.knPost) > 0.8)
    .sort(
      (a, b) =>
        Math.max(Math.abs(b.p.knPre), Math.abs(b.p.knPost)) -
        Math.max(Math.abs(a.p.knPre), Math.abs(a.p.knPost)),
    );
  console.log(
    `  - Over the ground, north–south (what the screen shows), the ships over 0.8 kn: ${fast.map((x) => `${x.s.name} ${kn(x.p.dy < 0 ? x.p.knPre : x.p.knPost)} ${x.p.dy < 0 ? "to 8.15" : "from 8.45"}`).join(", ")}.`,
  );
  console.log(
    "\n  Each allied ship's schedule (the share of her north–south move on the Bucentaure done by 8.15, 8.45, 10.00 and 11.40; her speed over the ground north (+) or south (−) before the wear and after it; the side she passes other ships on):\n",
  );
  for (const { s, p } of plans.sort((a, b) => b.p.to[1] - a.p.to[1])) {
    const lane =
      s.group === "gravina"
        ? "from the west into the wake"
        : p.dy < 0
          ? "to leeward (east)"
          : "to windward (west)";
    console.log(
      `  - ${s.name}${s.group === "gravina" ? " (Gravina's)" : ""}: ${pt(p.from)} → ${pt(p.to)} from the Bucentaure, ${f2(p.dy)} nm; ${ALLIED_HOURS.map((h) => `${Math.round(alliedShare(p, h) * 100)} %`).join(", ")}; ${p.knPre.toFixed(2)} kn, then ${p.knPost.toFixed(2)} kn; ${lane}`,
    );
  }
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
  const v = sub(endOf(s), P0(s));
  console.log(
    `- ${n}: in scene 2 ${pt(sub(P0(s), P0(vic)))} from the Victory, hull ${placed(s).heading.toFixed(0)}°; her end place a licence (the final check's G1), ${pt(BRITISH_END[n])} from the Victory: ${pt(P0(s))} → ${pt(endOf(s))}, ${f2(len(v))} nm on ${brg(v).toFixed(0)}°.`,
  );
}
{
  // The ways of the frigates and small craft that have one (G1, G5, G6): legs over the ground.
  const legs = (
    name: string,
    way: [number, P | null][],
    from: (t: number) => P,
  ) => {
    const s = find(
      name === "Hermione" || name === "Thémis" ? "combined" : "british",
      name,
    );
    const at = (i: number): P =>
      way[i][1] === null ? P0(s) : add(from(way[i][0]), way[i][1] as P);
    const out: string[] = [];
    for (let i = 1; i < way.length; i++) {
      if (way[i][0] > TS && way[i - 1][0] >= TS) continue;
      const d = sub(at(i), at(i - 1));
      const h = way[i][0] - way[i - 1][0];
      out.push(
        `to ${hm(way[i][0])} ${f2(len(d))} nm on ${brg(d).toFixed(0)}° (${f2(len(d) / h)} kn)`,
      );
    }
    console.log(`- ${name}, over the ground: ${out.join("; ")}.`);
  };
  for (const [n, w] of Object.entries(BRITISH_WAYS)) legs(n, w, vicAt);
  for (const [n, w] of Object.entries(ALLIED_WAYS)) legs(n, w, bucAt);
  const pk = find("british", "Pickle");
  const lie: P = add(P0(pk), [DRIFT.setKn * (PICKLE_LIES_TO - T0), 0]);
  const run = sub(endOf(pk), lie);
  const v8 = sub(vicAt(8), add(P0(pk), [DRIFT.setKn * 2, 0]));
  console.log(
    `- Pickle, over the ground: lying to until ${hm(PICKLE_LIES_TO)} (the set, ${f2(len(sub(lie, P0(pk))))} nm east); at 8.00 the Victory bears ${brg(v8).toFixed(0)}° true (${((brg(v8) + 21) % 360).toFixed(0)}° by compass; WSW is 247.5°), ${f2(len(v8))} nm; then to ${hm(TE)} ${f2(len(run))} nm on ${brg(run).toFixed(0)}° (${f2(len(run) / (TE - PICKLE_LIES_TO))} kn).`,
  );
  const df = find("british", "Defence");
  const o0 = sub(P0(df), P0(rsov));
  const o1 = sub(BRITISH_END.Defence, BRITISH_END["Royal Sovereign"]);
  const dfc = sub(BRITISH_END.Defence, BRITISH_END.Defiance);
  const run2 = sub(endOf(df), P0(df));
  console.log(
    `- Defence (G2): from the Royal Sovereign ${pt(o0)} → ${pt(o1)}; her end ${f2(len(dfc))} nm on ${brg(dfc).toFixed(0)}° from the Defiance; over the ground ${f2(len(run2))} nm on ${brg(run2).toFixed(0)}°, ${f2(len(run2) / (TE - T0))} kn.`,
  );
  const rs1140 = rsovAt(TS);
  const sa1140 = add(bucAt(TS), allied("Santa Ana"));
  console.log(
    `- The gap astern of the Redoutable at the end (the licences' check, OB6): the Redoutable ${pt(allied("Redoutable"))} and the Santa Ana ${pt(allied("Santa Ana"))} from the Bucentaure, ${f2(len(sub(allied("Santa Ana"), allied("Redoutable"))))} nm apart; at 11.40 the Santa Ana from the Royal Sovereign ${brg(sub(sa1140, rs1140)).toFixed(0)}° ${f2(len(sub(sa1140, rs1140)))} nm.`,
  );
}
for (const s of COMBINED.filter((x) => x.group === "frigates" && DAWN.has(x)))
  console.log(
    `- ${s.name}: ${pt(P0(s))} → ${pt(endOf(s))}, ${f2(len(sub(endOf(s), P0(s))))} nm, ${f2(len(sub(endOf(s), P0(s))) / (TE - T0))} kn`,
  );
