// Pure math for the Dry Mix Recipe Scaler: parsing, scaling, unit conversion and formatting.
// No page code here, so it can be tested in Node.
(function (root) {
  "use strict";
  const VOL = { tsp: 1, tbsp: 3, cup: 48 };             // in teaspoons
  const WT = { g: 1, oz: 28.349523125, lb: 453.59237 }; // in grams
  const UNIT_LABEL = { tsp: "tsp", tbsp: "tbsp", cup: "cup", g: "g", oz: "oz", lb: "lb", each: "" };

  // Approximate grams per US cup for common dry-mix ingredients (spooned and leveled).
  const DENSITY = [
    [/bread flour/, 127], [/whole wheat|wheat flour/, 120], [/cake flour/, 114], [/self.?rising/, 113],
    [/flour/, 120], [/corn ?meal/, 138], [/corn ?starch/, 128], [/powdered sugar|confectioner/, 120],
    [/brown sugar/, 213], [/sugar/, 200], [/buttermilk powder|powdered buttermilk|dry buttermilk/, 120],
    [/milk powder|powdered milk|dry milk|nonfat milk/, 68], [/butter powder|powdered butter/, 100],
    [/egg powder|powdered egg|dried egg/, 85], [/baking powder/, 230], [/baking soda/, 220],
    [/kosher salt/, 240], [/sea salt/, 270], [/salt/, 288], [/cocoa/, 85], [/oat/, 90],
    [/garlic powder/, 150], [/onion powder/, 110], [/pepper/, 110], [/paprika/, 110],
    [/bouillon|broth/, 180], [/cinnamon/, 125], [/yeast/, 150], [/chocolate chip/, 170], [/nutmeg|ginger|spice/, 100]
  ];
  function densityFor(name) {
    const n = String(name || "").toLowerCase();
    for (const [re, d] of DENSITY) if (re.test(n)) return d;
    return null;
  }

  // "1 1/2", "1½", "3/4", "0.5", ".25" -> number
  const UNI = { "¼": .25, "½": .5, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875 };
  function parseQty(s) {
    if (typeof s === "number") return isFinite(s) ? s : NaN;
    s = String(s || "").trim().replace(",", ".");
    if (!s) return NaN;
    let total = 0, found = false;
    s = s.replace(/([0-9])([¼½¾⅓⅔⅛⅜⅝⅞])/g, "$1 $2");
    for (const part of s.split(/\s+/)) {
      if (UNI[part] !== undefined) { total += UNI[part]; found = true; continue; }
      const f = part.match(/^(\d+)\/(\d+)$/);
      if (f) { if (+f[2] === 0) return NaN; total += +f[1] / +f[2]; found = true; continue; }
      if (/^\d*\.?\d+$/.test(part)) { total += parseFloat(part); found = true; continue; }
      return NaN;
    }
    return found ? total : NaN;
  }

  function kind(unit) { return VOL[unit] ? "vol" : WT[unit] ? "wt" : "each"; }

  // Convert between any two units. gPerCup bridges volume and weight.
  function convert(amount, from, to, gPerCup) {
    if (from === to) return amount;
    const kf = kind(from), kt = kind(to);
    if (kf === "each" || kt === "each") return NaN;
    if (kf === kt) return kf === "vol" ? amount * VOL[from] / VOL[to] : amount * WT[from] / WT[to];
    if (!(gPerCup > 0)) return NaN;
    if (kf === "vol") return amount * VOL[from] / VOL.cup * gPerCup / WT[to];
    return amount * WT[from] / gPerCup * VOL.cup / VOL[to];
  }

  function densityOf(ing) { return +ing.gPerCup > 0 ? +ing.gPerCup : densityFor(ing.name); }
  function gramsOf(ing, factor) {
    const q = parseQty(ing.qty);
    if (!isFinite(q)) return NaN;
    return convert(q * (factor || 1), ing.unit, "g", densityOf(ing));
  }
  function totalGrams(recipe, factor) {
    let sum = 0;
    for (const ing of recipe.ingredients) { const g = gramsOf(ing, factor); if (isFinite(g)) sum += g; }
    return sum;
  }
  function unknownWeights(recipe) {
    return recipe.ingredients.filter(i => parseQty(i.qty) > 0 && !isFinite(gramsOf(i))).map(i => i.name || "(unnamed)");
  }

  // mode: "times" (batch multiplier), "servings" (target servings), "weight" (target batch grams)
  function scaleFactor(recipe, mode, target) {
    const t = parseQty(target);
    if (!isFinite(t) || t <= 0) return 1;
    if (mode === "servings") { const base = parseQty(recipe.servings); return base > 0 ? t / base : 1; }
    if (mode === "weight") { const tot = totalGrams(recipe, 1); return tot > 0 ? t / tot : 1; }
    return t;
  }

  // Kitchen fractions: 1.5 -> "1 ½", 0.333 -> "⅓"
  const FR = [[0, ""], [1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [3 / 8, "⅜"], [1 / 2, "½"], [5 / 8, "⅝"], [2 / 3, "⅔"], [3 / 4, "¾"], [7 / 8, "⅞"], [1, ""]];
  function fraction(x) {
    if (!isFinite(x)) return "?";
    let whole = Math.floor(x), rem = x - whole, best = FR[0], err = 9;
    for (const f of FR) { const e = Math.abs(rem - f[0]); if (e < err) { err = e; best = f; } }
    if (best[0] === 1) { whole += 1; best = FR[0]; }
    if (!whole && !best[1]) return x > 0 ? "pinch" : "0";
    return (whole ? String(whole) : "") + (whole && best[1] ? " " : "") + best[1];
  }
  function round(x, d) { const p = Math.pow(10, d); return Math.round(x * p) / p; }
  function formatAmount(x, unit) {
    if (!isFinite(x)) return "?";
    if (unit === "g") return (x >= 100 ? Math.round(x) : round(x, 1)) + " g";
    if (unit === "oz") return round(x, x >= 10 ? 1 : 2) + " oz";
    if (unit === "lb") return round(x, 2) + " lb";
    if (unit === "each") return String(round(x, 2));
    const fr = fraction(x);
    if (fr === "pinch") return "pinch";
    return fr + " " + (unit === "cup" && x > 1.06 ? "cups" : UNIT_LABEL[unit]);
  }
  // Most readable US volume unit for an amount in teaspoons.
  function smartVolume(tsp) {
    if (tsp >= 12) return { amount: tsp / 48, unit: "cup" };
    if (tsp >= 3) return { amount: tsp / 3, unit: "tbsp" };
    return { amount: tsp, unit: "tsp" };
  }
  // One scaled ingredient in the chosen display unit.
  function display(ing, factor, showAs) {
    const q = parseQty(ing.qty);
    if (!isFinite(q)) return { text: "?", grams: NaN, approx: false };
    const amt = q * factor, d = densityOf(ing);
    const grams = convert(amt, ing.unit, "g", d);
    let unit = showAs || "original", value;
    if (unit === "original") { unit = ing.unit; value = amt; }
    else if (unit === "smart") {
      if (kind(ing.unit) === "vol") { const s = smartVolume(amt * VOL[ing.unit]); unit = s.unit; value = s.amount; }
      else { unit = ing.unit; value = amt; }
    } else value = convert(amt, ing.unit, unit, d);
    let approx = kind(ing.unit) !== kind(unit);
    if (!isFinite(value)) { unit = ing.unit; value = amt; approx = false; }
    return { text: formatAmount(value, unit), grams, approx };
  }

  const api = { VOL, WT, DENSITY, densityFor, parseQty, convert, gramsOf, totalGrams, unknownWeights, scaleFactor, fraction, formatAmount, smartVolume, display, kind };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Scaler = api;
})(typeof window !== "undefined" ? window : globalThis);
