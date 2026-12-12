// encounters.js — telegraphed enemy intents and the tactical choice bar.
// An ordinary encounter is a real decision: every option states its cost.
(function (g) {
  "use strict";
  g.MR = g.MR || {};
  const C = () => g.MR.CONFIG;

  function intentTiles(state, enemy) {
    // Line from the enemy toward the player: the tiles it will strike.
    const dx = Math.sign(state.px - enemy.x), dy = Math.sign(state.py - enemy.y);
    const tiles = [];
    if (enemy.kind === "wraith") return [{ x: state.px, y: state.py }];
    const len = enemy.kind === "goat" ? 4 : 3;
    for (let i = 1; i <= len; i++) tiles.push({ x: enemy.x + dx * i, y: enemy.y + dy * i });
    return tiles;
  }

  function nearestThreat(state) {
    const region = state.world.regions[state.region];
    let best = null, bestD = 99;
    for (const e of region.enemies) {
      if (!e.alive) continue;
      const d = Math.abs(e.x - state.px) + Math.abs(e.y - state.py);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best && bestD <= 4 ? best : null;
  }

  function tileAt(state, x, y) {
    const region = state.world.regions[state.region];
    if (y < 0 || y >= region.tiles.length || x < 0 || x >= region.tiles[0].length) return "#";
    return region.tiles[y][x];
  }

  // Build 3-4 choices whose outcomes depend on terrain, gear and food.
  function buildChoices(state, enemy) {
    const meta = C().enemies[enemy.kind];
    const hasCrampons = state.gear.includes("crampons");
    const onIce = tileAt(state, state.px, state.py) === "*" || tileAt(state, state.px + 1, state.py) === "*";
    const choices = [
      { key: "1", id: "strike", label: "STRIKE the " + meta.name, cost: "kill it, take a bite (-3 HP)", detail: state.gear.includes("axe") ? "ice axe: clean kill" : "bare hands: it bites back" },
      { key: "2", id: "sidestep", label: onIce ? "SIDESTEP onto the ice" : "SIDESTEP out of the line", cost: hasCrampons ? "crampons hold — it slides past, you are safe" : "no crampons: you may slide too (-2 HP)", detail: meta.intent + " line misses you" },
      { key: "3", id: "ration", label: "THROW A RATION", cost: state.food > 0 ? "-1 food, it leaves to eat" : "no food left!", detail: "no blood, no glory" },
      { key: "4", id: "brace", label: "BRACE", cost: "halve the hit, +2 stamina", detail: "stand your ground" }
    ];
    if (enemy.kind === "wraith") choices[1] = { key: "2", id: "sidestep", label: "STEP ASIDE from the swap", cost: state.gear.includes("ward") ? "ward charm blocks the swap" : "it swaps you toward the chasm", detail: "break its line of sight" };
    if (enemy.kind === "bandit") choices[2] = { key: "3", id: "ration", label: "PAY IT OFF", cost: state.food > 0 ? "-1 food, it leaves your gear alone" : "no food — it takes gear", detail: "cheaper than losing crampons" };
    return choices;
  }

  // Resolve a chosen option. Returns log lines; mutates state.
  function resolveChoice(state, enemy, choiceId) {
    const meta = C().enemies[enemy.kind];
    const log = [];
    if (choiceId === "strike") {
      enemy.hp -= state.gear.includes("axe") ? 6 : 4;
      if (enemy.hp <= 0) { enemy.alive = false; log.push("You strike down the " + meta.name + "."); }
      else log.push("You wound the " + meta.name + " (" + enemy.hp + " HP left).");
      if (!state.gear.includes("axe")) { state.hp -= 3; state.lastHurt = "bitten striking a " + meta.name; log.push("It bites back: -3 HP."); }
    } else if (choiceId === "sidestep") {
      if (enemy.kind === "wraith" && !state.gear.includes("ward")) {
        const ox = state.px, oy = state.py; state.px = enemy.x; state.py = enemy.y; enemy.x = ox; enemy.y = oy;
        log.push("The WRAITH swaps places with you! A ward charm would stop this.");
      } else if (state.gear.includes("crampons") || enemy.kind === "wraith") {
        log.push("You sidestep. The " + meta.name + " slides past on the ice — crampons hold you.");
        enemy.x += Math.sign(state.px - enemy.x) * 2;
      } else {
        state.hp -= 2; state.lastHurt = "slid on ice with no crampons";
        log.push("No crampons: you slide too. -2 HP, but its " + meta.intent + " misses.");
      }
    } else if (choiceId === "ration") {
      if (state.food > 0) { state.food -= 1; enemy.alive = false; log.push("You throw a ration. The " + meta.name + " leaves to eat. -1 food."); }
      else if (enemy.kind === "bandit" && state.gear.length) { const stolen = state.gear.pop(); log.push("No food: the BANDIT steals your " + C().gear[stolen].name + "!"); enemy.alive = false; }
      else { state.hp -= 2; state.lastHurt = "cornered by a " + meta.name + " with no food"; log.push("No food to throw. It lunges: -2 HP."); }
    } else if (choiceId === "brace") {
      state.hp -= 1; state.stamina = Math.min(12, state.stamina + 2); state.lastHurt = "braced against a " + meta.name;
      log.push("You brace: only -1 HP, +2 stamina. The " + meta.name + " circles for another turn.");
    }
    return log;
  }

  g.MR.intentTiles = intentTiles;
  g.MR.nearestThreat = nearestThreat;
  g.MR.buildChoices = buildChoices;
  g.MR.resolveChoice = resolveChoice;
})(typeof window !== "undefined" ? window : globalThis);
