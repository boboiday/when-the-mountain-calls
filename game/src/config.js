// config.js — constants, legend, gear and enemy tables. No logic.
(function (g) {
  "use strict";
  g.MR = g.MR || {};
  g.MR.CONFIG = {
    title: "Nine Regions, One Way Back",
    cols: 42, rows: 21, carrySlots: 3,
    startHp: 18, startStamina: 10, startFood: 4, defaultSeed: 8854,
    regions: [
      { name: "Low Pines", biome: "pine", note: "Trailhead. The exit home is here." },
      { name: "Scree Steps", biome: "scree", note: "Loose stone. Scree costs stamina." },
      { name: "Ice Shelf", biome: "ice", note: "Glare ice. Crampons stop the slide." },
      { name: "Wolf Hollow", biome: "pine", note: "Wolves hunt the hollow." },
      { name: "The Chasm", biome: "chasm", note: "A split in the mountain. Rope crosses it." },
      { name: "Goat Crags", biome: "scree", note: "Goats charge in straight lines." },
      { name: "Dark Cave", biome: "dark", note: "No light, no footing. Bring a lantern." },
      { name: "Wraith Col", biome: "ice", note: "Something here swaps places with you." },
      { name: "Summit Shrine", biome: "summit", note: "The far end of the mountain." }
    ],
    gear: {
      crampons: { glyph: "c", name: "CRAMPONS", effect: "ice does not slide you" },
      rope: { glyph: "r", name: "ROPE", effect: "cross chasms safely" },
      lantern: { glyph: "L", name: "LANTERN", effect: "see in the Dark Cave" },
      firebrand: { glyph: "F", name: "FIREBRAND", effect: "beast & curse fear flame" },
      ward: { glyph: "W", name: "WARD CHARM", effect: "wraiths cannot swap you" },
      axe: { glyph: "A", name: "ICE AXE", effect: "+1 strike, digs avalanche" }
    },
    enemies: {
      wolf: { glyph: "w", name: "WOLF", hp: 4, intent: "LUNGE", desc: "lunges in a line" },
      goat: { glyph: "g", name: "GOAT", hp: 5, intent: "CHARGE", desc: "charges in a line" },
      wraith: { glyph: "Y", name: "WRAITH", hp: 4, intent: "SWAP", desc: "swaps places with you" },
      bandit: { glyph: "b", name: "BANDIT", hp: 6, intent: "STEAL", desc: "steals a carried gear" }
    },
    quests: {
      relic: { label: "RECOVER THE RELIC", thing: "Sun Relic", glyph: "◆", needs: "lantern" },
      curse: { label: "BREAK THE CURSE", thing: "Cursed Bell", glyph: "♟", needs: "firebrand" },
      beast: { label: "DRIVE OUT THE BEAST", thing: "Summit Beast", glyph: "B", needs: "firebrand" }
    },
    legend: [
      ["@", "you"], ["w/g/Y/b", "enemies"], ["c r L F W A", "gear"],
      ["+", "gate"], ["*", "ice slides"], ['"', "deep snow"],
      [":", "scree"], ["X", "chasm=rope"], ["~", "meltwater"],
      ["!", "danger"], ["◆", "quest"], ["E", "exit home"]
    ]
  };
})(typeof window !== "undefined" ? window : globalThis);
