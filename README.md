<div align="center">

<img src="icon.svg" width="88" alt="Dry Mix Recipe Scaler icon: a jar with a label">

# Dry Mix Recipe Scaler

**Scale a dry-mix recipe, convert the units, and print jar labels and batch cards.** Made for anyone who mixes pancake, biscuit, cornbread or gravy mix in bulk.

[![Live](https://img.shields.io/badge/Live_app-GitHub_Pages-e8742c?style=flat-square&labelColor=1d2a5c)](https://bigo47025.github.io/dry-mix-recipe-scaler/)
[![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square&labelColor=1d2a5c)](LICENSE)

**[Open the live app](https://bigo47025.github.io/dry-mix-recipe-scaler/)**

</div>

| Recipe | Scaled ×3 | Converter | Label and batch card |
| :---: | :---: | :---: | :---: |
| <img src="docs/recipe.png" width="200" alt="Recipe editor with six ingredients"> | <img src="docs/scaled.png" width="200" alt="Triple batch with grams, batch weight and jars filled"> | <img src="docs/convert.png" width="200" alt="Converter: 2 1/2 cups flour to grams"> | <img src="docs/print.png" width="200" alt="Jar label preview and batch card"> |

## What you can do

- **Scale three ways**: by batch size (½×, 2×, 10×, or any number), by **servings** ("I need 90 biscuits"), or by **total batch weight** in grams
- **Show amounts as** smart kitchen units (12 tsp becomes ¼ cup), as written, or all in cups, tablespoons, teaspoons, grams or ounces
- Kitchen-friendly fractions: 1 ½ cups, ⅔ cup, ¾ tsp
- **Batch weight and jar count**: set the fill weight per jar and see about how many jars a batch fills
- **Quick converter** for cups, tbsp, tsp, grams, ounces and pounds, with typical weights for flour, cornmeal, sugar, milk powder, baking powder, salt and more (or your own grams per cup)
- **Printable jar labels**: product name, ingredients listed heaviest first, net weight in oz and g, date, and an optional maker line and directions, 1, 6 or 10 to a sheet
- **Printable batch card** with checkboxes, grams for each ingredient, batch number and sign-off lines
- **Saved recipes** in your browser: new, copy, delete, and four example mixes to start from
- Mobile first, works on any phone or computer

## How cups become grams

Moving between cups and grams needs an ingredient's weight per cup. The app knows typical spooned-and-leveled weights (all-purpose flour is about 120 g per cup, sugar about 200 g, salt about 288 g). Converted amounts are marked with an asterisk. For the most accurate numbers, weigh one cup of your own ingredient and use the converter's custom option.

```js
// scaler.js
function convert(amount, from, to, gPerCup) {
  if (from === to) return amount;
  const kf = kind(from), kt = kind(to);
  if (kf === kt) return kf === "vol" ? amount * VOL[from] / VOL[to] : amount * WT[from] / WT[to];
  if (!(gPerCup > 0)) return NaN;
  if (kf === "vol") return amount * VOL[from] / VOL.cup * gPerCup / WT[to];
  return amount * WT[from] / gPerCup * VOL.cup / VOL[to];
}
```

## Privacy

Recipes and label settings stay in your browser's local storage. No account, no server, no tracking.

Labeling rules differ by place. The label maker is a convenience; check what your area requires.

## Run it yourself

No build step and no packages.

```bash
git clone https://github.com/Bigo47025/dry-mix-recipe-scaler
cd dry-mix-recipe-scaler
python3 -m http.server 8000     # then open http://localhost:8000
node tests/scaler.test.js       # unit tests for the math
```

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | The page and print styles |
| `scaler.js` | Parsing, scaling, unit conversion and formatting, with no page code |
| `app.js` | Recipe editor, results, converter, labels, batch card and saving |
| `tests/scaler.test.js` | Unit tests for the math |
| `icon.svg`, `LICENSE` | Icon and MIT license |
