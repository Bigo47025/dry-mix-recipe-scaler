// Run with: node tests/scaler.test.js
const S = require('../assets/js/scaler.js');
let fails = 0; const a = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
a(S.parseQty('1 1/2') === 1.5, 'parses mixed fractions'); a(S.parseQty('1½') === 1.5, 'parses unicode fractions');
a(isNaN(S.parseQty('abc')), 'rejects text'); a(isNaN(S.parseQty('1/0')), 'rejects divide by zero');
a(S.convert(1, 'cup', 'tbsp') === 16, '1 cup = 16 tbsp'); a(S.convert(1, 'tbsp', 'tsp') === 3, '1 tbsp = 3 tsp');
a(Math.abs(S.convert(1, 'oz', 'g') - 28.35) < .01, '1 oz = 28.35 g'); a(S.convert(1, 'cup', 'g', 120) === 120, 'flour cup to grams');
a(Math.abs(S.convert(240, 'g', 'cup', 120) - 2) < 1e-9, 'grams back to cups'); a(isNaN(S.convert(1, 'cup', 'g')), 'no density gives NaN');
a(S.fraction(1.5) === '1 ½', 'fraction 1 ½'); a(S.fraction(0.33) === '⅓', 'fraction ⅓'); a(S.fraction(0.99) === '1', 'rounds up to 1');
const r = { servings: 12, ingredients: [{ qty: '2', unit: 'cup', name: 'all-purpose flour' }, { qty: '1', unit: 'tbsp', name: 'baking powder' }] };
a(S.scaleFactor(r, 'servings', 24) === 2, 'servings factor'); a(S.scaleFactor(r, 'times', '1/2') === .5, 'batch multiplier');
a(S.display(r.ingredients[0], 2, 'smart').text === '4 cups', 'scaled flour shows 4 cups');
a(S.display(r.ingredients[1], .25, 'smart').text === '¾ tsp', 'quarter batch baking powder ¾ tsp');
a(S.display(r.ingredients[0], 1, 'g').text === '240 g', 'flour in grams');
a(Math.abs(S.totalGrams(r, 1) - (240 + 230 / 16)) < 1e-9, 'batch weight');
a(Math.abs(S.scaleFactor(r, 'weight', S.totalGrams(r, 1) * 3) - 3) < 1e-9, 'target weight factor');
a(S.unknownWeights({ ingredients: [{ qty: 1, unit: 'cup', name: 'mystery' }] }).length === 1, 'flags unknown densities');
process.exitCode = fails ? 1 : 0;
