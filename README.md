<div align="center">

<a href="https://bigo47025.github.io/dry-mix-recipe-scaler/"><img src="docs/hero.png" alt="Dry Mix Recipe Scaler screenshot" width="100%"></a>

# Dry Mix Recipe Scaler

**Scale a recipe by batch, servings or weight, convert cups to grams, and print labels.**

<a href="https://bigo47025.github.io/dry-mix-recipe-scaler/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-d97706?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white">
<img alt="CSS" src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/dry-mix-recipe-scaler/)

</div>

**Scale a dry-mix recipe, convert the units, and print jar labels and batch cards.** Made for anyone who mixes pancake, biscuit, cornbread or gravy mix in bulk.

| Recipe | Scaled ×3 | Converter | Label and batch card |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/recipe.png" width="200" alt="Recipe editor with six ingredients"> | <img src="docs/screenshots/scaled.png" width="200" alt="Triple batch with grams, batch weight and jars filled"> | <img src="docs/screenshots/convert.png" width="200" alt="Converter: 2 1/2 cups flour to grams"> | <img src="docs/screenshots/print.png" width="200" alt="Jar label preview and batch card"> |

## Features

- **Scale three ways**: by batch size (½×, 2×, 10×, or any number), by **servings** ("I need 90 biscuits"), or by **total batch weight** in grams
- **Show amounts as** smart kitchen units (12 tsp becomes ¼ cup), as written, or all in cups, tablespoons, teaspoons, grams or ounces
- Kitchen-friendly fractions: 1 ½ cups, ⅔ cup, ¾ tsp
- **Batch weight and jar count**: set the fill weight per jar and see about how many jars a batch fills
- **Quick converter** for cups, tbsp, tsp, grams, ounces and pounds, with typical weights for flour, cornmeal, sugar, milk powder, baking powder, salt and more (or your own grams per cup)
- **Printable jar labels**: product name, ingredients listed heaviest first, net weight in oz and g, date, and an optional maker line and directions, 1, 6 or 10 to a sheet
- **Printable batch card** with checkboxes, grams for each ingredient, batch number and sign-off lines
- **Saved recipes** in your browser: new, copy, delete, and four example mixes to start from
- Mobile first, works on any phone or computer

## How it works

### How cups become grams

Moving between cups and grams needs an ingredient's weight per cup. The app knows typical spooned-and-leveled weights (all-purpose flour is about 120 g per cup, sugar about 200 g, salt about 288 g). Converted amounts are marked with an asterisk. For the most accurate numbers, weigh one cup of your own ingredient and use the converter's custom option.

```js
// assets/js/scaler.js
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

## Tech

- JavaScript
- HTML
- CSS
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/dry-mix-recipe-scaler.git
cd dry-mix-recipe-scaler
```

No build step and no packages.

```bash
python3 -m http.server 8000     # then open http://localhost:8000
node tests/scaler.test.js       # unit tests for the math
```

## Project structure

```text
dry-mix-recipe-scaler/
├── assets/
│   ├── css/  # styles
│   │   └── styles.css  # The page and print styles
│   ├── img/  # icons and images
│   │   └── icon.svg  # Icon and MIT license
│   └── js/  # app code
│       ├── app.js  # Recipe editor, results, converter, labels, batch card and saving
│       └── scaler.js  # Parsing, scaling, unit conversion and formatting, with no page code
├── docs/
│   ├── screenshots/  # screenshots used in this README
│   │   ├── convert.png
│   │   ├── print.png
│   │   ├── recipe.png
│   │   └── scaled.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   └── scaler.test.js  # Unit tests for the math
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
└── README.md
```

## License

Released under the [MIT License](LICENSE).
