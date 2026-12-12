// render.js — ASCII map + HUD panels. Big type, legible when shrunk.
(function (g) {
  "use strict";
  g.MR = g.MR || {};
  const C = () => g.MR.CONFIG;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const COLORS = { "#": "#5b6b7a", ".": "#8fa3b0", "*": "#7fd4e6", '"': "#dfe9ee", ":": "#c9a86a", "^": "#3f7d5a", X: "#e05a4e", "+": "#f2b33d", "~": "#4e9be0", A: "#e8eef2", S: "#6ee7a0", "!": "#ff5347", "@": "#ffd94d" };

  function mapHtml(state) {
    const region = state.world.regions[state.region];
    const threat = g.MR.nearestThreat(state);
    const danger = new Set();
    if (threat) for (const t of g.MR.intentTiles(state, threat)) danger.add(t.x + "," + t.y);
    const dark = region.biome === "dark" && !state.gear.includes("lantern");
    const night = state.phase === "return";
    const vision = dark ? 3 : night ? 9 : 99;
    let html = "";
    for (let y = 0; y < region.tiles.length; y++) {
      for (let x = 0; x < region.tiles[y].length; x++) {
        let ch = region.tiles[y][x], color = COLORS[ch] || "#cfe0ea", cls = "";
        const dist = Math.abs(x - state.px) + Math.abs(y - state.py);
        if (dist > vision) { ch = " "; }
        else {
          const item = region.items.find(i => i.x === x && i.y === y);
          const enemy = region.enemies.find(e => e.alive && e.x === x && e.y === y);
          const q = state.world.quest;
          if (q.region === state.region && !q.done && q.x === x && q.y === y) { ch = q.glyph; color = "#ffd94d"; cls = "glow"; }
          else if (item) { ch = C().gear[item.gearId].glyph; color = "#6ee7a0"; cls = "glow"; }
          else if (enemy) { ch = C().enemies[enemy.kind].glyph; color = "#ff7a5c"; cls = "glow"; }
          else if (state.region === 0 && x === 3 && y === 10) { ch = "E"; color = "#6ee7a0"; cls = "glow"; }
          if (danger.has(x + "," + y) && !(x === state.px && y === state.py)) { ch = "!"; color = "#ff5347"; cls = "danger"; }
          if (x === state.px && y === state.py) { ch = "@"; color = "#ffd94d"; cls = "player"; }
        }
        html += '<span class="' + cls + '" style="color:' + color + '">' + esc(ch) + "</span>";
      }
      html += "\n";
    }
    return html;
  }

  function minimapHtml(state) {
    let html = '<div class="minimap">';
    for (let i = 0; i < 9; i++) {
      const r = state.world.regions[i];
      let cls = "cell", label = String(i + 1);
      if (i === state.region) { cls += " here"; label = "@" + (i + 1); }
      else if (i === state.world.quest.region && !state.world.quest.done) { cls += " quest"; label = "◆" + (i + 1); }
      else if (r.visited) cls += " seen";
      html += '<div class="' + cls + '">' + label + "</div>";
    }
    return html + "</div>";
  }

  function objective(state) {
    if (state.phase === "return") return "OBJECTIVE: ← return to Region 1, step on E (exit home)";
    const q = state.world.quest;
    const dc = (q.region % 3) - (state.region % 3), dr = Math.floor(q.region / 3) - Math.floor(state.region / 3);
    const arrow = (dr < 0 ? "↑" : dr > 0 ? "↓" : "") + (dc > 0 ? "→" : dc < 0 ? "←" : "") || "◆ HERE";
    return "OBJECTIVE: " + arrow + " " + q.label + " in Region " + (q.region + 1);
  }

  function render(state) {
    const region = state.world.regions[state.region];
    const threat = g.MR.nearestThreat(state);
    const choices = threat && !state.over ? g.MR.buildChoices(state, threat) : null;
    state.choices = choices; state.threat = threat;
    const gearSlots = [0, 1, 2].map(i => {
      const id = state.gear[i];
      return id ? '<div class="slot full"><b>' + C().gear[id].glyph + " " + C().gear[id].name + "</b><span>" + C().gear[id].effect + "</span></div>"
                : '<div class="slot">— empty slot —</div>';
    }).join("");
    const intent = state.over
      ? '<div class="intent">☠ Run over — death is permanent. Press R for a new seed.</div>'
      : threat
      ? '<div class="intent">⚠ ' + C().enemies[threat.kind].name + " intends: " + C().enemies[threat.kind].intent +
        " next turn — ! tiles are where it will strike. Choose:</div>"
      : '<div class="intent calm">' + esc(region.note) + " Move with arrows / WASD. Enemies move only when you do.</div>";
    const choiceBar = choices
      ? choices.map(c => '<div class="choice"><b>[' + c.key + "] " + esc(c.label) + '</b><span>' + esc(c.cost) + "</span></div>").join("")
      : '<div class="choice wide"><b>Arrows/WASD</b><span>move · bump = strike</span></div><div class="choice wide"><b>[.] wait</b><span>[G] pick up / swap gear</span></div><div class="choice wide"><b>[?] help</b><span>[N] new seed</span></div>';
    const banner = state.banner ? '<div class="banner">' + esc(state.banner) + "</div>" : "";
    const changed = state.phase === "return" && state.changes.length
      ? '<div class="panel changed"><h3>THE PASS HAS CHANGED</h3>' + state.changes.map(c => "<p>• " + esc(c) + "</p>").join("") + "</div>" : "";
    const swap = state.swapPrompt ? '<div class="panel swap"><h3>CARRY SLOTS FULL (3/3)</h3><p>' + esc(state.swapPrompt) + "</p></div>" : "";
    const help = state.help ? '<div class="overlay"><h2>HOW TO PLAY</h2><p>Cross 9 connected regions. Follow the TRUE CLUE — it never lies.</p><p>Arrows/WASD move (bump = strike) · . wait · 1–4 encounter choice · G pick up / swap gear (3 slots) · ? help · N new seed · R restart after death.</p><p>Gear gates danger: crampons for ice, rope for chasms, lantern for the Dark Cave, firebrand for beast/curse, ward charm vs wraiths.</p><p>Finish the quest, then the pass changes — get home to Region 1. Death is permanent.</p></div>' : "";
    const end = state.over ? '<div class="overlay end"><h2>' + esc(state.over.title) + '</h2><p class="cause">' + esc(state.over.cause) + '</p><p>Seed ' + state.seed + " · Quest: " + esc(state.world.quest.label) + " · Reached Region " + (state.region + 1) + " / 9 (" + esc(region.name) + ") · Turns " + state.turn + '</p><p>Gear carried: ' + (state.gear.map(id => C().gear[id].name).join(", ") || "none") + '</p><p class="perm">' + esc(state.over.footer) + "</p></div>" : "";

    document.getElementById("app").innerHTML =
      '<header><div class="title">NINE REGIONS, ONE WAY BACK</div>' +
      '<div class="region">REGION ' + (state.region + 1) + " / 9 — " + esc(region.name.toUpperCase()) + "</div>" +
      '<div class="phase ' + state.phase + '">' + (state.phase === "return" ? "◀ RETURN HOME" : "OUTBOUND ▶") + "</div></header>" +
      '<main><section class="mapwrap">' + banner + '<pre id="map">' + mapHtml(state) + "</pre>" + help + end + "</section>" +
      '<aside>' +
      '<div class="panel quest"><h3>QUEST · SEED ' + state.seed + " · TURN " + state.turn + "</h3><p class=\"big\">" + esc(state.world.quest.label) + "</p><p>" + esc(objective(state)) + '</p><p class="vit">HP <b>' + state.hp + "/" + C().startHp + "</b> · STAMINA <b>" + state.stamina + "</b> · FOOD <b>" + state.food + "</b></p></div>" +
      '<div class="panel clue"><h3>TRUE CLUE</h3><p>' + esc(state.world.clue.text) + "</p></div>" +
      '<div class="panel"><h3>GEAR — 3 CARRY SLOTS</h3>' + gearSlots + "</div>" +
      changed + swap +
      '<div class="panel maplegend"><div><h3>THE 9 REGIONS</h3>' + minimapHtml(state) + '<p class="mini">@ you · ◆ quest · lit = visited</p></div>' +
      '<div class="legend"><h3>LEGEND</h3><p>' + C().legend.map(l => "<b>" + esc(l[0]) + "</b> " + esc(l[1])).join(" · ") + "</p></div></div>" +
      "</aside></main>" +
      '<footer>' + intent + '<div class="choices">' + choiceBar + "</div>" +
      '<div class="log">' + state.log.slice(-2).map(esc).join(" &nbsp;·&nbsp; ") + "</div>" +
      '<div class="credit">Original ASCII glyphs drawn in code — no external asset pack used. Keyboard only · offline · seeded (?seed=)</div></footer>';
  }
  g.MR.render = render;
})(typeof window !== "undefined" ? window : globalThis);
