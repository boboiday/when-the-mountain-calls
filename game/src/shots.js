// shots.js — deterministic staged screenshot states. These set REAL game
// state (positions, gear, phase, log) and let the normal renderer draw it.
(function (g) {
  "use strict";
  g.MR = g.MR || {};

  function clearArea(state, cx, cy, tile) {
    const r = state.world.regions[state.region];
    for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 7; x <= cx + 7; x++)
      if (r.tiles[y] && r.tiles[y][x] && r.tiles[y][x] !== "#") r.tiles[y][x] = tile || ".";
  }

  function applyShot(state, shot) {
    if (!shot) return;
    const W = state.world;
    if (shot === "cover") {
      // Ordinary encounter, Region 4/9: wolf telegraphs a lunge across ice.
      state.region = 3; W.regions[3].visited = true; W.regions[1].visited = true; W.regions[2].visited = true;
      state.px = 19; state.py = 10; state.turn = 47; state.hp = 14; state.stamina = 8; state.food = 3;
      state.gear = ["crampons", "rope", "lantern"];
      clearArea(state, 19, 10, ".");
      const r = W.regions[3];
      for (let x = 15; x <= 26; x++) { r.tiles[10][x] = "*"; r.tiles[11][x] = "*"; }
      r.enemies = [{ kind: "wolf", x: 23, y: 10, hp: 4, maxHp: 4, alive: true },
                   { kind: "wolf", x: 12, y: 6, hp: 4, maxHp: 4, alive: true }];
      r.items = [];
      state.log = ["Turn 47. Ice underfoot — crampons bite and hold.",
                   "The wolf's lunge line is marked ! — strike, sidestep, feed it, or brace."];
    } else if (shot === "gear") {
      // Gear gate, Region 5/9: chasm ahead, no rope, slots full, rope at feet.
      state.region = 4; [0, 1, 3, 4].forEach(i => W.regions[i].visited = true);
      state.px = 17; state.py = 10; state.turn = 63; state.hp = 12; state.stamina = 6; state.food = 2;
      state.gear = ["crampons", "lantern", "ward"];
      const r = W.regions[4];
      r.enemies = [{ kind: "goat", x: 30, y: 7, hp: 5, maxHp: 5, alive: true }];
      r.items = [{ gearId: "rope", x: 17, y: 11 }];
      state.banner = "CHASM AHEAD — ROPE REQUIRED TO CROSS";
      state.swapPrompt = "ROPE at your feet, slots 3/3. Press G: drop WARD CHARM, take ROPE — chasm (X) becomes safe. Without rope: -3 HP.";
      state.log = ["The chasm splits Region 5. No rope, no crossing.",
                   "Every pickup is a choice: 3 slots, 6 kinds of gear."];
    } else if (shot === "return") {
      // Return leg: quest done, pass changed, night + meltwater, go home.
      state.region = 4; W.regions.forEach(r => r.visited = true);
      state.px = 14; state.py = 10; state.turn = 118; state.hp = 9; state.stamina = 5; state.food = 1;
      state.gear = ["lantern", "rope", "axe"];
      state.phase = "return"; W.quest.done = true; state.cameFrom = W.quest.region - 3;
      state.changes = g.MR.applyReturnChanges(W, state.cameFrom);
      state.banner = "QUEST DONE — THE PASS HAS CHANGED. GET HOME.";
      const r = W.regions[4];
      r.enemies = [{ kind: "wolf", x: 20, y: 8, hp: 4, maxHp: 4, alive: true, tracker: true }];
      state.log = ["Night. Vision shrinks. Wolves are tracking you.",
                   "Meltwater floods the low path — wading costs stamina."];
    } else if (shot === "death") {
      // Permadeath outcome over the dimmed map.
      state.region = 6; [0, 1, 3, 4, 6].forEach(i => W.regions[i].visited = true);
      state.px = 20; state.py = 10; state.turn = 86; state.hp = 0; state.stamina = 0; state.food = 0;
      state.gear = ["crampons", "rope"];
      const r = W.regions[6];
      r.enemies = [{ kind: "wraith", x: 24, y: 10, hp: 4, maxHp: 4, alive: true }];
      state.over = { title: "☠ THE MOUNTAIN KEEPS YOU",
        cause: "Cause of death: swapped by a WRAITH in the Dark Cave with no lantern and no ward charm.",
        footer: "Death is permanent — no revive. Press R for a new seed." };
      state.log = ["The dark took the last of the light."];
    }
  }
  g.MR.applyShot = applyShot;
})(typeof window !== "undefined" ? window : globalThis);
