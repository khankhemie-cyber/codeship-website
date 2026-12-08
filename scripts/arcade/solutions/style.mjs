// Style Station reference solutions (test-only; never shipped to the browser).
// rules: the full CSS a kid ends with; list: the <ul> items in order.
const r = (sel, prop, value) => ({ sel, prop, value });
export const STYLE_SOLUTIONS = {
  "paint-it": { rules: [r("h1", "color", "tomato")] },
  "sky-colour": { rules: [r("body", "background-color", "skyblue")] },
  "big-words": { rules: [r("h1", "font-size", "48px"), r("p", "font-size", "24px")] },
  "centre-stage": { rules: [r("h1", "color", "tomato"), r("h1", "text-align", "center"), r("p", "text-align", "center")] },
  "crew-list": { rules: [r("li", "color", "mediumpurple")], list: ["nova", "robo", "luna"] },
  "badge-border": { rules: [r("body", "background-color", "navy"), r(".badge", "border", "4px dashed gold"), r(".badge", "color", "gold"), r("h1", "color", "white")] },
  "list-bullets": { rules: [r("ul", "list-style-type", "square"), r("li", "font-size", "24px")], list: ["apple", "carrot", "battery"] },
  "room-to-breathe": {
    rules: [r("body", "background-color", "gold"), r(".badge", "border", "3px solid navy"), r("body", "padding", "24px"), r(".badge", "padding", "16px")],
  },
  "style-bugs": { rules: [r("h1", "color", "gold"), r("body", "background-color", "navy"), r(".badge", "border", "3px solid white")] },
  "launch-poster": {
    rules: [
      r("body", "background-color", "mediumpurple"),
      r("h1", "color", "gold"),
      r("h1", "font-size", "48px"),
      r("h1", "text-align", "center"),
      r("ul", "list-style-type", "circle"),
      r("li", "color", "white"),
    ],
    list: ["banana", "cookie", "battery"],
  },
};
