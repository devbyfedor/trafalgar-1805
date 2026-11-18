# The order of battle: how it was made

The record behind `../trafalgar-order-of-battle.md` and `../order-of-battle.json` (session 45, 18 November 2026). The document and the two JSON files are the project's word; this folder shows how each choice was reached.

## The steps

1. **Research.** Eleven groups, one agent each, every fact from at least two sources: `gb-weather` (Nelson's column), `gb-lee-a` and `gb-lee-b` (Collingwood's column), `gb-small` (the British frigates, schooner and cutter), `fr-a` and `fr-b` (the French ships of the line), `es-a` and `es-b` (the Spanish), `fr-small` (the French frigates and brigs), `formation-gb` and `formation-allied` (the fleets at dawn and about noon, the columns, the allied line, Nelson's plan). The drafts are not kept; the final files carry everything they had that survived.
2. **Check.** A second agent checked each draft against the sources it cited and at least one more: `checks/<group>.check.json`, every fact with a verdict (confirmed, corrected, disputed, unverifiable, missing). Five of these checks were lost when the connection dropped; for four of those groups (`gb-lee-a`, `gb-lee-b`, `gb-small`, `formation-gb`) a fresh check was run on the final version (`checks/<group>.check2.json`), and `formation-allied` was checked again from its draft.
3. **Rulings.** A third agent went back to the sources on every point a check contested and wrote the final group file (`groups/<group>.final.json`), with a `rulings` array: what was decided and why (`draft`, `checker`, `both-partly`, `disputed`; `stage: recheck` for the second round).
4. **Cross-checks.** One agent checked the battle and the storm across both fleets (who took each prize, who towed whom, the retakings, the wrecks, the totals): `patches/reconcile-events.json`, with the totals. Another checked every ship's station against the formation sections: `patches/reconcile-stations.json`. A last read of the assembled document in three parts: `patches/review-gb.json`, `review-fr.json`, `review-es.json`. One patch mirrors a variant in the Bellerophon's entry: `reconcile-final.json`. The patches were applied field by field, each refused if the field had changed since it was read (none was), and each is recorded in the group file's `rulings` with `ruling: reconcile`.
5. **Scene 3's history research (session 47).** The corrections ruled in `../scene-03/` (the Montañés counted 25th, three French casualty splits from Desbrière's tables, the Victory's bearing up, the Royal Sovereign at noon on Tizard's plan of 1913, and others) were applied the same way: the ship groups by `patches/scene3-history.json`, the two formation files by hand with rulings of the same shape. The record of every correction, applied or not, is `../scene-03/history-section/data-corrections.md`; a few texts of `patches/reconcile-events.json` (James's and Desbrière's totals) were corrected in place and say so.

## Rebuilding the document

The ship sections of the document and the two JSON files are generated from the group files, so they cannot disagree. After changing a group file:

```
node scripts/research/order-of-battle-assemble.mjs build docs/research/order-of-battle/groups . docs/research/order-of-battle/groups/head.md docs/research/order-of-battle/groups/tail.md
node_modules/.bin/biome format --write docs/research/order-of-battle.json docs/research/order-of-battle-facts.json
```

`head.md` and `tail.md` are the document's opening and its "Open points"; the formation sections are `formation-gb.final.md` and `formation-allied.final.md` as they stand; for the ship groups only the opening paragraph of `<group>.final.md` is used. The script also applies the house style (Cádiz, a.m. and p.m., "p." before page numbers) and prints a check: the 73 ids, the counts, the places in each column and in the allied line.

## Sources

The period texts were read in their archive.org scans (identifiers in the document's "Sources"); nothing downloaded is in the repository. Quotations follow `../README.md`: our own words, short public-domain quotations only where the wording is the evidence.
