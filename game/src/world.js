// world.js — 9 connected regions, gates, quest + true clue, gear placement,
// and the changed pass on the return leg. Pure generation; no DOM.
(function (g) {
  "use strict";
  g.MR = g.MR || {};
  const C = () => g.MR.CONFIG;

  function blankRegion(rng, idx) {
    const { cols, rows, regions } = C();
    const meta = regions[idx];
    const tiles = [];
    for (let y = 0; y < rows; y++) {
      const row = [];
      for (let x = 0; x < cols; x++) {
        if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) row.push("#");
        else {
          let t = ".";
          const r = rng.next();
          if (meta.biome === "ice" && r < 0.34) t = "*";
          else if (meta.biome === "scree" && r < 0.30) t = ":";
          else if (meta.biome === "chasm" && x >= 19 && x <= 22) t = "X";
          else if (r < 0.10) t = '"';
          else if (r < 0.16) t = "^"; // pine / rock, blocks
          row.push(t);
        }
      }
      tiles.push(row);
    }
    // Gates on each shared edge (3x3 grid): N/S/E/W neighbours.
    const col = idx % 3, rowIdx = Math.floor(idx / 3);
    const midX = Math.floor(cols / 2), midY = Math.floor(rows / 2);
    const gates = {};
    if (rowIdx > 0) { tiles[0][midX] = "+"; gates.N = { x: midX, y: 0, to: idx - 3 }; }
    if (rowIdx < 2) { tiles[rows - 1][midX] = "+"; gates.S = { x: midX, y: rows - 1, to: idx + 3 }; }
    if (col > 0) { tiles[midY][0] = "+"; gates.W = { x: 0, y: midY, to: idx - 1 }; }
    if (col < 2) { tiles[midY][cols - 1] = "+"; gates.E = { x: cols - 1, y: midY, to: idx + 1 }; }
    // Clear a walkable cross so every region is traversable.
    for (let x = 1; x < cols - 1; x++) if (tiles[midY][x] === "^") tiles[midY][x] = ".";
    for (let y = 1; y < rows - 1; y++) if (tiles[y][midX] === "^") tiles[y][midX] = ".";
    if (meta.biome === "chasm") for (let y = 1; y < rows - 1; y++) for (let x = 19; x <= 22; x++) tiles[y][x] = "X";
    return { idx, name: meta.name, biome: meta.biome, note: meta.note, tiles, gates, enemies: [], items: [], visited: false };
  }

  function freeSpot(rng, region, taken) {
    const { cols, rows } = C();
    for (let tries = 0; tries < 300; tries++) {
      const x = rng.range(2, cols - 3), y = rng.range(2, rows - 3);
      const t = region.tiles[y][x];
      if ((t === "." || t === ":" || t === "*") && !taken.has(x + "," + y)) { taken.add(x + "," + y); return { x, y }; }
    }
    return { x: 3, y: 3 };
  }

  function generateWorld(seed) {
    const rng = g.MR.makeRng(seed);
    const regions = [];
    for (let i = 0; i < 9; i++) regions.push(blankRegion(rng, i));

    const questKinds = ["relic", "curse", "beast"];
    const questKind = questKinds[seed % 3];
    const questRegion = [8, 7, 8][seed % 3]; // far from Region 1
    const q = C().quests[questKind];
    const takenQ = new Set();
    const qpos = freeSpot(rng, regions[questRegion], takenQ);
    const quest = { kind: questKind, label: q.label, thing: q.thing, glyph: q.glyph, needs: q.needs, region: questRegion, x: qpos.x, y: qpos.y, done: false };

    // Gear in earlier regions so gates can be answered; 3 slots force choices.
    const placements = [
      ["crampons", 1], ["rope", 3], ["lantern", 4], ["firebrand", 5], ["ward", 6], ["axe", 2]
    ];
    for (const [gearId, ri] of placements) {
      const taken = new Set(regions[ri].items.map(i => i.x + "," + i.y));
      const p = freeSpot(rng, regions[ri], taken);
      regions[ri].items.push({ gearId, x: p.x, y: p.y });
    }
    // Enemies by region flavour.
    const roster = [[], ["bandit"], ["wolf"], ["wolf", "wolf"], ["goat"], ["goat", "bandit"], ["wraith"], ["wraith", "wolf"], ["wolf"]];
    regions.forEach((region, i) => {
      const taken = new Set();
      for (const kind of roster[i]) {
        const p = freeSpot(rng, region, taken);
        region.enemies.push({ kind, x: p.x, y: p.y, hp: C().enemies[kind].hp, maxHp: C().enemies[kind].hp, alive: true });
      }
    });
    regions[0].visited = true;
    return { seed, regions, quest, clue: buildClue(quest) };
  }

  // The clue is derived from actual placement, so it is always true.
  function buildClue(quest) {
    const target = C().regions[quest.region].name;
    const gearName = C().gear[quest.needs].name;
    const dir = quest.region >= 6 ? "far south-east" : "south-east";
    return {
      text: quest.thing + ": Region " + (quest.region + 1) + " (" + target + "), " + dir +
        ". Bring " + gearName + " — " + C().gear[quest.needs].effect + ".",
      region: quest.region, needs: quest.needs
    };
  }

  // Completing the quest changes the pass for the walk home.
  function applyReturnChanges(world, cameFromRegion) {
    const changes = [];
    // 1) Avalanche seals the gate you came through (in the quest region).
    const qr = world.regions[world.quest.region];
    for (const dir of Object.keys(qr.gates)) {
      if (qr.gates[dir].to === cameFromRegion) {
        const gt = qr.gates[dir];
        qr.tiles[gt.y][gt.x] = "A"; gt.sealed = true;
        changes.push("Avalanche sealed the gate back to Region " + (cameFromRegion + 1) + ".");
      }
    }
    // 2) Meltwater floods low tiles in two regions.
    for (const ri of [2, 4]) {
      const region = world.regions[ri];
      for (let y = 1; y < region.tiles.length - 1; y++)
        for (let x = 1; x < region.tiles[y].length - 1; x++)
          if (region.tiles[y][x] === "." && (x + y) % 5 === 0) region.tiles[y][x] = "~";
    }
    changes.push("Meltwater (~) floods low paths — wading costs stamina.");
    // 3) Night falls; wolves track you; a shortcut opens.
    changes.push("Night: vision shrinks, wolves track you. Shortcut (S) opened in Region 5.");
    const r5 = world.regions[4];
    r5.tiles[10][1] = "S"; r5.gates.SHORTCUT = { x: 1, y: 10, to: 0, shortcut: true };
    // Extra wolves on the return leg.
    for (const ri of [1, 3]) {
      const region = world.regions[ri];
      region.enemies.push({ kind: "wolf", x: 8, y: 6, hp: 4, maxHp: 4, alive: true, tracker: true });
    }
    return changes;
  }

  g.MR.generateWorld = generateWorld;
  g.MR.applyReturnChanges = applyReturnChanges;
  if (typeof module !== "undefined" && module.exports) module.exports = { generateWorld, applyReturnChanges };
})(typeof window !== "undefined" ? window : globalThis);
