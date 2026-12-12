// main.js — game state, turn loop, win/death. Enemies move only on your turn.
(function (g) {
  "use strict";
  const MR = g.MR, C = MR.CONFIG;
  let state = null;

  function newGame(seed) {
    const world = MR.generateWorld(seed);
    state = {
      seed, world, region: 0, px: 4, py: 10, phase: "outbound",
      hp: C.startHp, stamina: C.startStamina, food: C.startFood, turn: 0,
      gear: [], log: ["Seed " + seed + ". " + world.clue.text], changes: [],
      banner: "", swapPrompt: "", help: false, over: null, lastHurt: "the mountain", cameFrom: 0
    };
    return state;
  }

  function tile(x, y) {
    const r = state.world.regions[state.region];
    if (y < 0 || y >= r.tiles.length || x < 0 || x >= r.tiles[0].length) return "#";
    return r.tiles[y][x];
  }
  function say(msg) { state.log.push(msg); }

  function die(cause) {
    state.hp = Math.min(state.hp, 0);
    state.over = { title: "☠ THE MOUNTAIN KEEPS YOU", cause: "Cause of death: " + cause + ".",
      footer: "Death is permanent — no revive. Press R for a new seed." };
  }
  function checkDeath() { if (state.hp <= 0 && !state.over) die(state.lastHurt); }

  function completeQuest() {
    const q = state.world.quest;
    if (!state.gear.includes(q.needs)) {
      say("The " + q.thing + " will not yield: you need " + C.gear[q.needs].name + " (" + C.gear[q.needs].effect + "). The clue told the truth.");
      return;
    }
    q.done = true; state.phase = "return";
    state.changes = MR.applyReturnChanges(state.world, state.cameFrom);
    state.banner = "QUEST DONE — THE PASS HAS CHANGED. GET HOME.";
    say(q.label + " — done. Now the mountain changes behind you. Return to Region 1.");
  }

  function enemyTurn() {
    const region = state.world.regions[state.region];
    for (const e of region.enemies) {
      if (!e.alive) continue;
      const d = Math.abs(e.x - state.px) + Math.abs(e.y - state.py);
      if (d === 1) { state.hp -= 2; state.lastHurt = "mauled by a " + C.enemies[e.kind].name; say("The " + C.enemies[e.kind].name + " hits you: -2 HP."); }
      else if (d <= 6 || e.tracker) {
        const dx = Math.sign(state.px - e.x), dy = Math.sign(state.py - e.y);
        const nx = e.x + (Math.abs(state.px - e.x) >= Math.abs(state.py - e.y) ? dx : 0);
        const ny = e.y + (Math.abs(state.px - e.x) >= Math.abs(state.py - e.y) ? 0 : dy);
        const t = tile(nx, ny);
        if (t !== "#" && t !== "^" && t !== "X") { e.x = nx; e.y = ny; }
      }
    }
    if (state.turn % 12 === 0 && state.turn > 0) {
      if (state.food > 0) { state.food--; say("You eat a ration. Food " + state.food + "."); }
      else { state.hp -= 1; state.lastHurt = "starvation on the pass"; say("No food: hunger costs 1 HP."); }
    }
    checkDeath();
  }

  function move(dx, dy) {
    if (state.over) return;
    const nx = state.px + dx, ny = state.py + dy;
    const region = state.world.regions[state.region];
    const enemy = region.enemies.find(e => e.alive && e.x === nx && e.y === ny);
    state.banner = ""; state.swapPrompt = "";
    if (enemy) { // bump = strike
      enemy.hp -= state.gear.includes("axe") ? 3 : 2;
      say(enemy.hp <= 0 ? "You strike down the " + C.enemies[enemy.kind].name + "." : "You hit the " + C.enemies[enemy.kind].name + " (" + enemy.hp + " HP left).");
      if (enemy.hp <= 0) enemy.alive = false;
      state.turn++; enemyTurn(); return;
    }
    const t = tile(nx, ny);
    if (t === "#" || t === "^") { say("Blocked. The mountain does not move for you."); return; }
    if (t === "A") { say(state.gear.includes("axe") ? "Avalanche debris. Even the ice axe needs a full turn — press . to dig." : "AVALANCHE sealed this gate. No way through — find another route home."); return; }
    if (t === "X" && !state.gear.includes("rope")) { state.hp -= 3; state.lastHurt = "fell into the chasm with no rope"; say("CHASM: no ROPE, you slip on the edge: -3 HP. Rope makes this safe."); state.turn++; enemyTurn(); return; }
    if (t === "+" || t === "S") {
      const gate = Object.values(region.gates).find(gt => gt.x === nx && gt.y === ny);
      if (gate) {
        state.cameFrom = state.region; state.region = gate.to;
        const dest = state.world.regions[gate.to]; dest.visited = true;
        state.px = dx > 0 ? 1 : dx < 0 ? C.cols - 2 : nx;
        state.py = dy > 0 ? 1 : dy < 0 ? C.rows - 2 : ny;
        if (gate.shortcut) { state.px = 4; state.py = 10; }
        say("Region " + (gate.to + 1) + " / 9 — " + dest.name + ". " + dest.note);
        state.turn++; enemyTurn(); return;
      }
    }
    state.px = nx; state.py = ny; state.turn++;
    if (t === "*" && !state.gear.includes("crampons")) { state.px += dx; if (tile(state.px, state.py) === "#") state.px -= dx; say("ICE: no crampons — you slide one extra tile!"); }
    if (t === "*") say("Ice underfoot. Crampons bite and hold.");
    if (t === '"' || t === ":") { state.stamina = Math.max(0, state.stamina - 1); say((t === '"' ? "Deep snow" : "Scree") + " costs 1 stamina."); }
    if (t === "~") { state.stamina = Math.max(0, state.stamina - 1); say("Meltwater: wading costs 1 stamina."); }
    if (t === "X") say("ROPE holds. You cross the chasm safely.");
    const q = state.world.quest;
    if (q.region === state.region && !q.done && q.x === state.px && q.y === state.py) completeQuest();
    if (state.phase === "return" && state.region === 0 && state.px === 3 && state.py === 10) {
      state.over = { title: "★ YOU CAME BACK", cause: "Quest done, changed pass crossed, home alive.",
        footer: "The mountain let you go — this time. Press R for a new seed." };
      return;
    }
    enemyTurn();
  }

  function pickup() {
    const region = state.world.regions[state.region];
    const idx = region.items.findIndex(i => Math.abs(i.x - state.px) + Math.abs(i.y - state.py) <= 1);
    if (idx < 0) { say("No gear within reach. Stand next to it and press G."); MR.render(state); return; }
    const item = region.items[idx], meta = C.gear[item.gearId];
    if (state.gear.length < C.carrySlots) {
      state.gear.push(item.gearId); region.items.splice(idx, 1);
      say("Picked up " + meta.name + " — " + meta.effect + ". Slots " + state.gear.length + "/3.");
    } else {
      const dropped = state.gear.shift();
      state.gear.push(item.gearId); region.items.splice(idx, 1);
      region.items.push({ gearId: dropped, x: state.px + 1, y: state.py });
      state.swapPrompt = "Swapped: dropped " + C.gear[dropped].name + " for " + meta.name + " (" + meta.effect + "). 3 slots means every pickup is a choice — G again to swap back.";
      say(state.swapPrompt);
    }
    state.turn++; enemyTurn(); MR.render(state);
  }

  function handle(action) {
    if (action.type === "help") { state.help = !state.help; MR.render(state); return; }
    if (action.type === "newseed") { newGame(state.seed + 1); MR.render(state); return; }
    if (action.type === "restart") { newGame(state.over ? state.seed + 1 : state.seed); MR.render(state); return; }
    if (state.over) return;
    if (action.type === "move") move(action.dx, action.dy);
    else if (action.type === "wait") {
      const region = state.world.regions[state.region];
      const sealed = Object.values(region.gates).find(gt => gt.sealed && Math.abs(gt.x - state.px) + Math.abs(gt.y - state.py) <= 1);
      if (sealed && state.gear.includes("axe")) { region.tiles[sealed.y][sealed.x] = "+"; sealed.sealed = false; say("Ice axe work: you dig through the avalanche. Gate open."); }
      else { state.stamina = Math.min(12, state.stamina + 1); say("You wait and breathe. +1 stamina."); }
      state.turn++; enemyTurn();
    } else if (action.type === "choice") {
      MR.render(state); // refresh threat/choices
      const choice = (state.choices || []).find(c => c.key === action.key);
      if (choice && state.threat) { MR.resolveChoice(state, state.threat, choice.id).forEach(say); state.turn++; checkDeath(); if (!state.over) enemyTurn(); }
    } else if (action.type === "pickup") { pickup(); return; }
    checkDeath(); MR.render(state);
  }

  const params = new URLSearchParams(location.search);
  const seed = parseInt(params.get("seed") || C.defaultSeed, 10) || C.defaultSeed;
  newGame(seed);
  if (MR.applyShot) MR.applyShot(state, params.get("shot"), newGame);
  MR.bindInput(handle);
  MR.render(state);
  g.__state = state;
})(window);
