// input.js — keyboard only. Arrows/WASD, . wait, 1-4 choices, G, ?, N, R.
(function (g) {
  "use strict";
  g.MR = g.MR || {};
  function bindInput(handler) {
    window.addEventListener("keydown", ev => {
      const k = ev.key;
      const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                     w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
      if (dirs[k]) { ev.preventDefault(); handler({ type: "move", dx: dirs[k][0], dy: dirs[k][1] }); }
      else if (k === ".") handler({ type: "wait" });
      else if (["1", "2", "3", "4"].includes(k)) handler({ type: "choice", key: k });
      else if (k === "g" || k === "G") handler({ type: "pickup" });
      else if (k === "?") handler({ type: "help" });
      else if (k === "n" || k === "N") handler({ type: "newseed" });
      else if (k === "r" || k === "R") handler({ type: "restart" });
    });
  }
  g.MR.bindInput = bindInput;
})(typeof window !== "undefined" ? window : globalThis);
