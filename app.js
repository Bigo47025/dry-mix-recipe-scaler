(() => {
  "use strict";
  const S = window.Scaler;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const UNITS = [["cup", "cup"], ["tbsp", "tbsp"], ["tsp", "tsp"], ["g", "g"], ["oz", "oz"], ["lb", "lb"], ["each", "each"]];
  const uid = () => Math.random().toString(36).slice(2, 10);
  const ing = (qty, unit, name) => ({ qty, unit, name, gPerCup: "" });

  const SAMPLES = () => [
    { id: uid(), name: "Buttermilk Biscuit Mix", servings: "36", servingLabel: "biscuits", ingredients: [
      ing("6", "cup", "All-purpose flour"), ing("1", "cup", "Buttermilk powder"), ing("3", "tbsp", "Baking powder"),
      ing("1", "tbsp", "Sugar"), ing("2", "tsp", "Salt"), ing("1", "tsp", "Baking soda")] },
    { id: uid(), name: "Pancake Mix", servings: "48", servingLabel: "pancakes", ingredients: [
      ing("6", "cup", "All-purpose flour"), ing("1", "cup", "Buttermilk powder"), ing("1/3", "cup", "Sugar"),
      ing("2", "tbsp", "Baking powder"), ing("1", "tbsp", "Baking soda"), ing("1", "tbsp", "Salt")] },
    { id: uid(), name: "Cornbread Mix", servings: "32", servingLabel: "squares", ingredients: [
      ing("3", "cup", "Cornmeal"), ing("3", "cup", "All-purpose flour"), ing("1/2", "cup", "Sugar"),
      ing("1/2", "cup", "Nonfat milk powder"), ing("3", "tbsp", "Baking powder"), ing("2", "tsp", "Salt")] },
    { id: uid(), name: "Country Gravy Mix", servings: "8", servingLabel: "cups of gravy", ingredients: [
      ing("1 1/3", "cup", "Nonfat milk powder"), ing("3/4", "cup", "All-purpose flour"), ing("2", "tsp", "Black pepper"),
      ing("1", "tsp", "Salt"), ing("1", "tsp", "Onion powder")] }
  ];

  // ---- state ----
  const load = (k, d) => { try { const v = localStorage.getItem("dmrs." + k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem("dmrs." + k, JSON.stringify(v)); } catch {} };
  let recipes = load("recipes", null);
  if (!Array.isArray(recipes) || !recipes.length) { recipes = SAMPLES(); save("recipes", recipes); }
  let currentId = load("current", recipes[0].id);
  if (!recipes.find(r => r.id === currentId)) currentId = recipes[0].id;
  let draft = JSON.parse(JSON.stringify(recipes.find(r => r.id === currentId)));
  let settings = Object.assign({ mode: "times", target: "2", showAs: "smart", jarFill: "113" }, load("settings", {}));
  let labelS = Object.assign({ name: "", net: "", by: "", note: "", copies: "6", batch: "", notes: "" }, load("label", {}));
  let dirty = false;

  const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 1700); };
  const factor = () => S.scaleFactor(draft, settings.mode, settings.target);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

  // ---- tabs ----
  function showTab(t) {
    document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
    document.querySelectorAll(".tab-panel").forEach(p => p.hidden = p.id !== "tab-" + t);
    if (t === "recipes") renderRecipes();
    if (t === "print") renderPrint();
    if (t === "convert") renderConvert();
    window.scrollTo(0, 0);
  }

  // ---- editor ----
  function renderEditor() {
    $("#rName").value = draft.name; $("#rServings").value = draft.servings; $("#rServingLabel").value = draft.servingLabel || "";
    $("#ingList").innerHTML = draft.ingredients.map((g, i) => `<div class="ing${g.qty !== "" && !(S.parseQty(g.qty) >= 0) ? " bad" : ""}" data-i="${i}">
      <input data-k="qty" value="${esc(g.qty)}" placeholder="1 1/2" inputmode="text" aria-label="Amount">
      <select data-k="unit" aria-label="Unit">${UNITS.map(([v, l]) => `<option value="${v}"${v === g.unit ? " selected" : ""}>${l}</option>`).join("")}</select>
      <input data-k="name" value="${esc(g.name)}" placeholder="Ingredient" aria-label="Ingredient">
      <button class="del" data-del="${i}" aria-label="Remove ingredient">×</button></div>`).join("");
  }

  function renderResult() {
    const f = factor(), show = settings.showAs;
    $("#factorPill").textContent = "×" + (Math.round(f * 100) / 100);
    $("#resTitle").textContent = draft.name ? draft.name + " (scaled)" : "Scaled recipe";
    $("#resBody").innerHTML = draft.ingredients.filter(g => g.name || g.qty).map(g => {
      const d = S.display(g, f, show), gr = d.grams;
      return `<tr><td class="${d.approx ? "approx" : ""}">${esc(d.text)}${d.approx ? " *" : ""}</td><td>${esc(g.name)}</td><td class="num">${isFinite(gr) ? Math.round(gr) + " g" : "?"}</td></tr>`;
    }).join("") || `<tr><td colspan="3" class="hint">Add an ingredient above.</td></tr>`;
    const tot = S.totalGrams(draft, f);
    $("#statWeight").textContent = tot >= 1000 ? (tot / 1000).toFixed(2) + " kg" : Math.round(tot) + " g";
    const base = S.parseQty(draft.servings);
    $("#statServ").textContent = base > 0 ? Math.round(base * f * 10) / 10 : "-";
    $("#statServLabel").textContent = draft.servingLabel || "servings";
    const fill = S.parseQty(settings.jarFill);
    $("#statJars").textContent = fill > 0 && tot > 0 ? (Math.floor(tot / fill * 10) / 10) : "-";
    const unk = S.unknownWeights(draft);
    const msgs = [];
    if (unk.length) msgs.push("No typical weight known for: " + unk.join(", ") + ". Batch weight leaves them out.");
    if (draft.ingredients.some(g => S.display(g, f, show).approx)) msgs.push("* converted between volume and weight using typical ingredient weights.");
    $("#warn").textContent = msgs.join(" ");
    const tl = { times: "Multiply by", servings: "Target " + (draft.servingLabel || "servings"), weight: "Target batch weight (g)" }[settings.mode];
    $("#targetLabel").textContent = tl;
    document.querySelectorAll("#quick button").forEach(b => b.classList.toggle("on", settings.mode === "times" && S.parseQty(settings.target) === +b.dataset.x));
    $("#quick").hidden = settings.mode !== "times";
  }

  function renderScaleControls() {
    document.querySelectorAll("#modeSeg button").forEach(b => b.classList.toggle("on", b.dataset.mode === settings.mode));
    $("#target").value = settings.target; $("#showAs").value = settings.showAs; $("#jarFill").value = settings.jarFill;
  }
  const saveSettings = () => save("settings", settings);

  function setMode(m) {
    const f = factor(); settings.mode = m;
    if (m === "times") settings.target = String(Math.round(f * 100) / 100);
    if (m === "servings") { const b = S.parseQty(draft.servings); settings.target = b > 0 ? String(Math.round(b * f)) : "12"; }
    if (m === "weight") settings.target = String(Math.round(S.totalGrams(draft, f)));
    saveSettings(); renderScaleControls(); renderResult();
  }

  // ---- recipes ----
  function commit() {
    const i = recipes.findIndex(r => r.id === draft.id);
    const copy = JSON.parse(JSON.stringify(draft));
    if (i >= 0) recipes[i] = copy; else recipes.push(copy);
    save("recipes", recipes); save("current", draft.id); dirty = false;
  }
  function open(id) {
    if (dirty && !confirm("You have unsaved changes. Open another recipe anyway?")) return;
    const r = recipes.find(x => x.id === id); if (!r) return;
    currentId = id; save("current", id); draft = JSON.parse(JSON.stringify(r)); dirty = false;
    settings.mode = "times"; settings.target = "1"; saveSettings();
    renderEditor(); renderScaleControls(); renderResult(); showTab("scale");
  }
  function renderRecipes() {
    $("#recipeList").innerHTML = recipes.map(r => `<li class="${r.id === draft.id ? "cur" : ""}">
      <div class="meta"><b>${esc(r.name || "Untitled")}</b><span>${r.ingredients.length} ingredients · makes ${esc(r.servings)} ${esc(r.servingLabel || "servings")}</span></div>
      <button data-open="${r.id}">Open</button><button data-dup="${r.id}">Copy</button><button class="danger" data-rm="${r.id}">Delete</button></li>`).join("")
      || `<li><div class="meta"><b>No recipes yet</b><span>Tap New recipe to start.</span></div></li>`;
  }

  // ---- convert ----
  const ALLU = [["cup", "cups"], ["tbsp", "tablespoons"], ["tsp", "teaspoons"], ["g", "grams"], ["oz", "ounces"], ["lb", "pounds"]];
  const INGS = [["All-purpose flour", 120], ["Bread flour", 127], ["Cornmeal", 138], ["Cornstarch", 128], ["Sugar", 200], ["Brown sugar", 213], ["Powdered sugar", 120],
    ["Buttermilk powder", 120], ["Nonfat milk powder", 68], ["Baking powder", 230], ["Baking soda", 220], ["Salt", 288], ["Kosher salt", 240], ["Cocoa powder", 85], ["Rolled oats", 90]];
  function renderConvert() {
    if (!$("#cFrom").options.length) {
      const opts = ALLU.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
      $("#cFrom").innerHTML = opts; $("#cTo").innerHTML = opts; $("#cTo").value = "g";
      $("#cIng").innerHTML = INGS.map(([n, d]) => `<option value="${d}">${n} (${d} g per cup)</option>`).join("") + `<option value="custom">Custom...</option>`;
    }
    const amt = S.parseQty($("#cAmt").value), from = $("#cFrom").value, to = $("#cTo").value;
    const custom = $("#cIng").value === "custom"; $("#cCustomWrap").hidden = !custom;
    const d = custom ? S.parseQty($("#cCustom").value) : +$("#cIng").value;
    const out = S.convert(amt, from, to, d);
    $("#cOut").textContent = isFinite(amt) && isFinite(out) ? `${S.formatAmount(amt, from)} = ${S.formatAmount(out, to)}${S.kind(to) === "vol" ? " (" + (Math.round(out * 100) / 100) + ")" : ""}` : "Enter an amount";
  }

  // ---- print ----
  function labelData() {
    const f = factor();
    const list = draft.ingredients.filter(g => g.name).map(g => ({ name: g.name, grams: S.gramsOf(g, f) }));
    list.sort((a, b) => (isFinite(b.grams) ? b.grams : -1) - (isFinite(a.grams) ? a.grams : -1));
    const fill = S.parseQty(settings.jarFill);
    const net = S.parseQty(labelS.net) > 0 ? S.parseQty(labelS.net) : (fill > 0 ? fill : Math.round(S.totalGrams(draft, f)));
    return { name: labelS.name || draft.name || "Dry Mix", ingredients: list.map(x => x.name), net, date: labelS.date || today() };
  }
  function labelHTML() {
    const L = labelData(), oz = Math.round(L.net / 28.3495 * 10) / 10;
    const d = new Date(L.date + "T12:00:00");
    return `<div class="jar-label"><p class="ln">${esc(L.name)}</p>
      <p><b>Ingredients:</b> ${esc(L.ingredients.join(", ") || "-")}</p>
      ${labelS.note ? `<p><b>Directions:</b> ${esc(labelS.note)}</p>` : ""}
      ${labelS.by ? `<p><b>Made by:</b> ${esc(labelS.by)}</p>` : ""}
      <div class="row"><span>Net wt. ${oz} oz (${Math.round(L.net)} g)</span><span>Made ${isNaN(d) ? "" : d.toLocaleDateString()}</span></div></div>`;
  }
  function cardHTML() {
    const f = factor(), tot = S.totalGrams(draft, f), base = S.parseQty(draft.servings);
    const rows = draft.ingredients.filter(g => g.name || g.qty).map(g => {
      const d = S.display(g, f, settings.showAs === "original" ? "smart" : settings.showAs), w = S.display(g, f, "g");
      return `<tr><td class="box"><span></span></td><td><b>${esc(d.text)}</b></td><td>${esc(g.name)}</td><td style="text-align:right;color:#555">${isFinite(w.grams) ? Math.round(w.grams) + " g" : ""}</td></tr>`;
    }).join("");
    return `<div class="batch-card"><h4>${esc(draft.name || "Batch")}${labelS.batch ? " · Batch " + esc(labelS.batch) : ""}</h4>
      <p class="sub">Scale ×${Math.round(f * 100) / 100} · about ${Math.round(tot)} g${base > 0 ? " · makes " + Math.round(base * f * 10) / 10 + " " + esc(draft.servingLabel || "servings") : ""}</p>
      <table>${rows}</table>
      ${labelS.notes ? `<p><b>Notes:</b> ${esc(labelS.notes)}</p>` : ""}
      <div class="lines"><div>Date</div><div>Mixed by</div><div>Jars filled</div><div>Checked</div></div></div>`;
  }
  function renderPrint() {
    $("#lName").value = labelS.name || draft.name || ""; $("#lNet").value = labelS.net; $("#lNet").placeholder = settings.jarFill || "113";
    $("#lDate").value = labelS.date || today(); $("#lBy").value = labelS.by; $("#lNote").value = labelS.note; $("#lCopies").value = labelS.copies;
    $("#bNum").value = labelS.batch; $("#bNotes").value = labelS.notes;
    $("#labelPreview").innerHTML = labelHTML(); $("#cardPreview").innerHTML = cardHTML();
  }
  function doPrint(kind) {
    const area = $("#printArea");
    if (kind === "labels") { area.className = "print-area labels"; area.innerHTML = Array(+labelS.copies || 1).fill(labelHTML()).join(""); }
    else { area.className = "print-area"; area.innerHTML = cardHTML(); }
    window.print();
  }

  // ---- events ----
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.tab) return showTab(b.dataset.tab);
    if (b.dataset.goto) return showTab(b.dataset.goto);
    if (b.dataset.mode) return setMode(b.dataset.mode);
    if (b.dataset.x) { settings.mode = "times"; settings.target = b.dataset.x; saveSettings(); renderScaleControls(); return renderResult(); }
    if (b.dataset.del !== undefined) { draft.ingredients.splice(+b.dataset.del, 1); dirty = true; renderEditor(); return renderResult(); }
    if (b.id === "addIng") { draft.ingredients.push(ing("", "cup", "")); dirty = true; renderEditor(); const last = document.querySelectorAll('.ing input[data-k="qty"]'); last[last.length - 1].focus(); return; }
    if (b.id === "saveBtn") { commit(); return toast("Recipe saved"); }
    if (b.id === "newRecipe") { if (dirty && !confirm("Discard unsaved changes?")) return; draft = { id: uid(), name: "New recipe", servings: "12", servingLabel: "servings", ingredients: [ing("", "cup", "")] }; commit(); settings.target = "1"; settings.mode = "times"; saveSettings(); renderEditor(); renderScaleControls(); renderResult(); return showTab("scale"); }
    if (b.id === "restoreSamples") { const have = new Set(recipes.map(r => r.name)); const add = SAMPLES().filter(r => !have.has(r.name)); recipes.push(...add); save("recipes", recipes); renderRecipes(); return toast(add.length ? `Added ${add.length} examples` : "Examples already here"); }
    if (b.dataset.open) return open(b.dataset.open);
    if (b.dataset.dup) { const r = recipes.find(x => x.id === b.dataset.dup); const c = JSON.parse(JSON.stringify(r)); c.id = uid(); c.name = r.name + " (copy)"; recipes.push(c); save("recipes", recipes); renderRecipes(); return toast("Copied"); }
    if (b.dataset.rm) {
      const r = recipes.find(x => x.id === b.dataset.rm); if (!confirm(`Delete "${r.name}"?`)) return;
      recipes = recipes.filter(x => x.id !== r.id);
      if (!recipes.length) recipes = SAMPLES();
      save("recipes", recipes);
      if (draft.id === r.id) { draft = JSON.parse(JSON.stringify(recipes[0])); dirty = false; save("current", draft.id); renderEditor(); renderResult(); }
      return renderRecipes();
    }
    if (b.id === "printLabels") return doPrint("labels");
    if (b.id === "printCard") return doPrint("card");
  });

  document.addEventListener("input", e => {
    const t = e.target;
    const row = t.closest(".ing");
    if (row) { const g = draft.ingredients[+row.dataset.i]; g[t.dataset.k] = t.value; dirty = true;
      if (t.dataset.k === "qty") row.classList.toggle("bad", t.value !== "" && !(S.parseQty(t.value) >= 0));
      return renderResult(); }
    if (t.id === "rName") { draft.name = t.value; dirty = true; return renderResult(); }
    if (t.id === "rServings") { draft.servings = t.value; dirty = true; return renderResult(); }
    if (t.id === "rServingLabel") { draft.servingLabel = t.value; dirty = true; return renderResult(); }
    if (t.id === "target") { settings.target = t.value; saveSettings(); return renderResult(); }
    if (t.id === "showAs") { settings.showAs = t.value; saveSettings(); return renderResult(); }
    if (t.id === "jarFill") { settings.jarFill = t.value; saveSettings(); return renderResult(); }
    if (["cAmt", "cFrom", "cTo", "cIng", "cCustom"].includes(t.id)) return renderConvert();
    const lmap = { lName: "name", lNet: "net", lDate: "date", lBy: "by", lNote: "note", lCopies: "copies", bNum: "batch", bNotes: "notes" };
    if (lmap[t.id]) { labelS[lmap[t.id]] = t.value; save("label", labelS); $("#labelPreview").innerHTML = labelHTML(); $("#cardPreview").innerHTML = cardHTML(); }
  });
  document.addEventListener("change", e => { if (e.target.tagName === "SELECT") e.target.dispatchEvent(new Event("input", { bubbles: true })); });
  window.addEventListener("beforeunload", e => { if (dirty) { commit(); } });

  renderEditor(); renderScaleControls(); renderResult();
  window.DMRS = { get draft() { return draft; }, get recipes() { return recipes; }, factor };
})();
