#!/usr/bin/env node
// The CI gate. Loads index.html's script into a bare VM context (no
// document, so the page never boots) and checks the book: every lesson
// has its nine parts, every calculator reproduces the numbers its worked
// example quotes (and a chosen list of the figures the prose quotes from it
// elsewhere, the second cases; and some of the numbers no calculator
// produces, to their own arithmetic), every lesson's figure draws from its calculator's
// defaults with a caption in words, every card and glossary entry points
// at a lesson, and the repository never uses the name of the framework
// the case replaced. Cross-references are counted only where the prose
// writes Lesson or Lessons before the ids, never from a bare backticked
// capital, which in this course is a variable.
// No dependencies; runs on the Node that ships with the CI runner.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const problems = [];
const fail = (m) => problems.push(m);

// ---- load the data and engine without a DOM -------------------------
const scripts = html.match(/<script>([\s\S]*?)<\/script>/g) || [];
if (scripts.length !== 1) fail(`expected exactly one <script>, found ${scripts.length}`);
const src = scripts[0].replace(/^<script>/, "").replace(/<\/script>$/, "");
const ctx = vm.createContext({ Math, console });
let BOOK;
try { BOOK = vm.runInContext(src + "\nBOOK", ctx); } catch (e) { fail("script failed to load: " + e.message); }

if (BOOK) {
  const { LESSONS, CARDS, GLOSSARY, PARTS, RULES, SESSION_FIELDS, fmt, md, plain, firstSentence, FIG } = BOOK;
  if (!FIG || typeof FIG.render !== "function") fail("the engine has lost FIG, the figure renderer");
  if (typeof plain !== "function" || typeof firstSentence !== "function") fail("the engine has lost plain/firstSentence, which the lessons page summarises with");
  // every mention of a lesson renders as a link to it, so the web the gate below counts is one a reader can follow
  { const beyond = String.fromCharCode(65 + LESSONS.length), linked = md(`see Lessons A and B, Lesson C's note, and Lesson ${beyond}.`);
    for (const id of ["A", "B", "C"]) if (!linked.includes(`href="#/lesson/${id}"`)) fail(`the engine no longer renders a mention of Lesson ${id} as a link to it`);
    if (linked.includes(`href="#/lesson/${beyond}"`)) fail(`the engine links Lesson ${beyond}, which does not exist`);
    if (md("the resample count `B` and a bare B").includes("href=")) fail("the engine links a bare capital, which is a variable in this course"); }

  // ---- lessons ---------------------------------------------------------
  // A cross-reference is the word Lesson(s) and then ids: "Lesson F", "Lessons A
  // and F", "Lessons H to N", backticks optional. A bare `B` is deliberately not
  // one: single capitals are variables in this course's notation (Lesson G's `B`
  // is the bootstrap resample count), so counting them would let a formula satisfy
  // the refers-to-another-lesson gate below, and would raise a phantom dangling
  // reference if a lesson were ever renamed. The id pattern is every capital, not
  // A–N, so that an id which does not exist fails loudly instead of being ignored.
  const ID = "[A-Z]\\b", TAIL = "(?:'s)?", ONE = "`?" + ID + "`?" + TAIL;
  const MENTION = new RegExp("Lessons?\\s+(" + ONE + "(?:\\s*(?:,|and|or|to|through|[-–])\\s*" + ONE + ")*)", "g");
  const EACH = new RegExp("`?(" + ID + ")`?", "g");
  const RANGE = new RegExp("`?(" + ID + ")`?" + TAIL + "\\s*(?:to|through|[-–])\\s*`?(" + ID + ")`?", "g");
  const lessonRefs = (text) => {
    const refs = new Set();
    for (const mention of String(text).matchAll(MENTION)) {
      for (const id of mention[1].matchAll(EACH)) refs.add(id[1]);
      for (const range of mention[1].matchAll(RANGE)) { // "Lessons H to N" names every lesson between them
        const a = range[1].charCodeAt(0), b = range[2].charCodeAt(0);
        for (let c = Math.min(a, b); c <= Math.max(a, b); c++) refs.add(String.fromCharCode(c));
      }
    }
    return refs;
  };
  if (LESSONS.length < 12) fail(`expected at least 12 lessons (A–L), found ${LESSONS.length}`);
  LESSONS.forEach((l, i) => {
    const want = String.fromCharCode(65 + i);
    if (l.id !== want) fail(`lesson ${i} has id ${l.id}, expected ${want}`);
    if (!l.title) fail(`lesson ${l.id} has no title`);
    // the gentle track's plain-words page: present, substantial, and in words (no backtick mathematics)
    if (typeof l.gentle !== "string" || l.gentle.trim().length < 300) fail(`lesson ${l.id}: gentle page missing or too short`);
    else if (l.gentle.includes("`")) fail(`lesson ${l.id}: the gentle page is words, not notation`);
    // the business question behind the engineering question: present, substantial, in words, and a question
    if (typeof l.business !== "string" || l.business.trim().length < 150) fail(`lesson ${l.id}: business question missing or too short`);
    else if (l.business.includes("`")) fail(`lesson ${l.id}: the business question is words, not notation`);
    else if (!l.business.includes("?")) fail(`lesson ${l.id}: the business question does not ask one`);
    for (const [key, name] of PARTS) {
      if (key === "diagnostic") {
        if (!l.diagnostic || !l.diagnostic.q || !l.diagnostic.a) fail(`lesson ${l.id}: diagnostic needs q and a`);
      } else if (typeof l[key] !== "string" || l[key].trim().length < 40) fail(`lesson ${l.id}: part "${name}" missing or too short`);
    }
    // markup sanity: balanced backticks and bold markers in every part
    for (const key of Object.keys(l)) {
      const texts = key === "diagnostic" ? [l.diagnostic.q, l.diagnostic.a] : (typeof l[key] === "string" ? [l[key]] : []);
      for (const t of texts) {
        if ((t.match(/`/g) || []).length % 2) fail(`lesson ${l.id}: unbalanced backticks in ${key}`);
        if ((t.match(/\*\*/g) || []).length % 2) fail(`lesson ${l.id}: unbalanced ** in ${key}`);
        try { md(t); } catch (e) { fail(`lesson ${l.id}: ${key} does not render: ${e.message}`); }
      }
    }
    // the figure: the worked example as a picture, drawn from the calculator's defaults, with a caption in words for the gentle page
    const f = l.figure;
    if (!f || typeof f.draw !== "function" || !f.title) fail(`lesson ${l.id}: figure missing (title, gentle, caption, draw)`);
    else {
      if (typeof f.gentle !== "string" || f.gentle.trim().length < 120) fail(`lesson ${l.id}: the figure's gentle caption is missing or too short`);
      else if (f.gentle.includes("`")) fail(`lesson ${l.id}: the figure's gentle caption is words, not notation`);
      if (typeof f.caption !== "string" || f.caption.trim().length < 40) fail(`lesson ${l.id}: the figure's caption is missing or too short`);
      for (const t of [f.gentle, f.caption]) if (typeof t === "string" && ((t.match(/`/g) || []).length % 2 || (t.match(/\*\*/g) || []).length % 2)) fail(`lesson ${l.id}: unbalanced markup in a figure caption`);
      if (l.calc) { try { const d = Object.fromEntries(l.calc.inputs.map(x => [x[0], x[2]])); const out = FIG.render(f.draw(d, l.calc.compute(d)), f.title);
          if (!/<svg /.test(out)) fail(`lesson ${l.id}: the figure drew nothing`); } catch (e) { fail(`lesson ${l.id}: the figure does not draw: ${e.message}`); } }
    }
    // The lessons page shows the first sentence of the question. It must end a
    // sentence, carry no leftover markup, and cut where the sentence really ends:
    // the character after it in the question is whitespace or nothing, which is
    // what a cut inside 0.84 or mid-word fails.
    if (firstSentence && plain) {
      const summary = firstSentence(l.question), body = plain(l.question).trim(), rest = body.slice(summary.length);
      if (/[*`]/.test(summary)) fail(`lesson ${l.id}: the lessons-page summary leaks markup: ${summary}`);
      else if (!/[.?!]$/.test(summary)) fail(`lesson ${l.id}: the lessons-page summary does not end a sentence: ${summary}`);
      else if (rest && !/^\s/.test(rest)) fail(`lesson ${l.id}: the lessons-page summary cuts mid-token: …${summary.slice(-30)}`);
    }
    // every lesson refers to at least one other lesson, so the book is a web not a list
    const refs = new Set(); for (const key of ["principle", "maths", "assumptions", "pitfall", "application"]) for (const ref of lessonRefs(l[key])) refs.add(ref);
    if (refs.size === 0 && i > 0) fail(`lesson ${l.id} never refers to another lesson`);
    refs.forEach(r => { if (!LESSONS.find(x => x.id === r)) fail(`lesson ${l.id} refers to lesson ${r}, which does not exist`); });

    // ---- calculator reproduces the worked example -----------------------
    const c = l.calc;
    if (!c || !Array.isArray(c.inputs) || !Array.isArray(c.outputs) || typeof c.compute !== "function" || !c.expect) { fail(`lesson ${l.id}: calculator incomplete`); return; }
    const defaults = Object.fromEntries(c.inputs.map(x => [x[0], x[2]]));
    let r; try { r = c.compute(defaults); } catch (e) { fail(`lesson ${l.id}: compute threw: ${e.message}`); return; }
    const decimals = Object.fromEntries(c.outputs.map(o => [o[0], o[2]]));
    for (const [k, want] of Object.entries(c.expect)) {
      if (!(k in decimals)) { fail(`lesson ${l.id}: expect.${k} is not an output`); continue; }
      const got = r[k]; const d = decimals[k]; const tol = 0.5 * Math.pow(10, -d) + 1e-9;
      if (typeof got !== "number" || Math.abs(got - want) > tol) fail(`lesson ${l.id}: ${k} computes to ${fmt(got, d + 2)}, example says ${want}`);
      // the number quoted in the example prose must be the one the calculator produces
      const shown = fmt(want, d); const grouped = shown.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      const prose = l.example.replace(/−/g, "-"); // prose writes a real minus sign; the calculator a hyphen
      if (!prose.includes(shown) && !prose.includes(grouped)) fail(`lesson ${l.id}: example prose does not quote ${k} = ${shown}`);
    }
    if (c.verdictKey && typeof r[c.verdictKey] !== "string") fail(`lesson ${l.id}: verdict output missing`);
  });

  // ---- exams -----------------------------------------------------------
  const { EXAMS } = BOOK;
  LESSONS.forEach(l => {
    const ex = EXAMS && EXAMS[l.id];
    if (!Array.isArray(ex) || ex.length < 4) { fail(`lesson ${l.id}: exam needs at least four questions`); return; }
    ex.forEach((x, i) => {
      const tag = `lesson ${l.id} exam question ${i + 1}`;
      if (!x.q || x.q.length < 20) fail(`${tag}: question missing or too short`);
      if (!Array.isArray(x.o) || x.o.length < 3) fail(`${tag}: needs at least three options`);
      else { if (new Set(x.o).size !== x.o.length) fail(`${tag}: duplicate options`); if (!Number.isInteger(x.a) || x.a < 0 || x.a >= x.o.length) fail(`${tag}: answer index out of range`); }
      if (!x.why || x.why.length < 20) fail(`${tag}: no reason given`);
    });
    // the correct option must not always sit in the same place
    const positions = new Set(ex.map(x => x.a)); if (positions.size < 2) fail(`lesson ${l.id}: every correct answer is in the same position`);
  });
  Object.keys(EXAMS || {}).forEach(id => { if (!LESSONS.find(l => l.id === id)) fail(`exam for lesson ${id}, which does not exist`); });

  // ---- rules, cards, glossary, session -------------------------------
  if (RULES.length !== 10) fail(`expected ten reasoning rules, found ${RULES.length}`);
  const CAL = BOOK.CALIBRATION;
  if (!CAL || !Array.isArray(CAL.questions) || CAL.questions.length < 3) fail("the start page needs at least three calibration questions");
  else {
    CAL.questions.forEach((x, i) => { if (!x.q || !Array.isArray(x.o) || x.o.length < 3 || !Number.isInteger(x.a) || x.a < 0 || x.a >= x.o.length) fail(`calibration question ${i + 1} is malformed`); });
    if (new Set(CAL.questions.map(x => x.a)).size < 2) fail("every calibration answer is in the same position");
    if (!CAL.self || !Array.isArray(CAL.self.o) || !Number.isInteger(CAL.self.gentleAt)) fail("the calibration's self-report question is malformed");
    if (!Number.isInteger(CAL.passAt) || CAL.passAt < 1 || CAL.passAt > CAL.questions.length) fail("calibration passAt out of range");
    if (!CAL.verdict || !CAL.verdict.gentle || !CAL.verdict.standard) fail("the calibration needs both verdicts");
  }
  // the static figures on the case and start pages draw too
  for (const [name, obj] of [["home", BOOK.SITE], ["case", BOOK.CASE], ["start", CAL]]) { if (!obj || !obj.figure) continue;
    try { if (!/<svg /.test(FIG.render(obj.figure.spec, obj.figure.title))) fail(`the ${name} page's figure drew nothing`); } catch (e) { fail(`the ${name} page's figure does not draw: ${e.message}`); } }
  CARDS.forEach(c => { if (!LESSONS.find(l => l.id === c.lesson)) fail(`card ${c.id} points at lesson ${c.lesson}`); if (!c.lines || c.lines.length < 5) fail(`card ${c.id} is thin`); });
  GLOSSARY.forEach(g => { if (!lessonRefs(g[1]).size) fail(`glossary entry "${g[0]}" names no lesson`); });
  if (SESSION_FIELDS.length !== 5) fail("the session note has five lines");
  const { READING } = BOOK;
  if (!Array.isArray(READING) || READING.length < 5) fail("the reading list is missing or thin");
  else READING.forEach((r, i) => {
    if (!r.cite || !r.why || !Array.isArray(r.lessons) || !r.lessons.length) fail(`reading entry ${i + 1} needs cite, why and lessons`);
    else r.lessons.forEach(id => { if (!LESSONS.find(l => l.id === id)) fail(`reading entry ${i + 1} points at lesson ${id}`); });
  });
}

// ---- exercises ------------------------------------------------------
// Every exercise asks the reader to work on their own evaluation, so every
// one also offers a way through for a reader who has not got one, and says
// what it costs in time. Both are promises to the reader, so both are gated.
if (BOOK) {
  const { LESSONS } = BOOK;
  LESSONS.forEach(l => {
    if (!/\*\*No evaluation of your own\?\*\*/.test(l.exercise))
      fail(`lesson ${l.id}: the exercise offers no way through for a reader without an evaluation of their own`);
    if (!/\*[^*]+\*\s*$/.test(l.exercise))
      fail(`lesson ${l.id}: the exercise does not end with how long it takes`);
  });

  // The fallbacks quote Reference Set 2, and the course's rule is that a
  // number in the prose is checked against what produces it. The calculators
  // cover their own examples; these come from the csv, so they are counted
  // here. Derived figures (the intra-cluster correlation, the design effect)
  // depend on an estimator choice and are deliberately not pinned.
  const csv = path.join(root, "data", "reference-set-2.csv");
  if (!fs.existsSync(csv)) fail("data/reference-set-2.csv is missing, and the exercises quote it");
  else {
    const lines = fs.readFileSync(csv, "utf8").trim().split(/\r?\n/);
    const head = lines[0].split(","), idx = (c) => head.indexOf(c);
    const rows = lines.slice(1).map(l => l.split(","));
    const yes = (v) => /^(true|1|yes)$/i.test((v || "").trim());
    const kept = (r) => yes(r[idx("published")]) || yes(r[idx("master")]);
    const outings = new Map();
    rows.forEach(r => { const o = r[idx("outing")]; const e = outings.get(o) || { n: 0, k: 0 }; e.n++; if (kept(r)) e.k++; outings.set(o, e); });
    const smallest = [...outings.values()].sort((a, b) => a.n - b.n)[0];
    const facts = [
      ["frames", rows.length, 12713],
      ["keepers", rows.filter(kept).length, 41],
      ["outings", outings.size, 33],
      ["frames in the smallest outing", smallest.n, 30],
      ["keepers in the smallest outing", smallest.k, 0],
      ["outings with no keeper", [...outings.values()].filter(o => o.k === 0).length, 23],
      ["rows with no ISO", rows.filter(r => !(r[idx("iso")] || "").trim()).length, 2474],
    ];
    facts.forEach(([what, got, want]) => { if (got !== want) fail(`the exercises say Reference Set 2 has ${want} ${what}; the csv has ${got}`); });
    // Lesson P quotes the sharpness score's tail: its mean, its median, the size of the top one per cent and what that one per cent does to the mean
    const sharp = rows.map(r => parseFloat(r[idx("sharpness")])).filter(x => isFinite(x)).sort((a, b) => a - b);
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const top = Math.floor(sharp.length * 0.01);
    const tail = [
      ["mean sharpness", Math.round(mean(sharp)), 375],
      ["median sharpness", Math.round(sharp[Math.floor(sharp.length / 2)]), 121],
      ["frames in the top one per cent", top, 127],
      ["shift of the mean from the top one per cent", Math.round(mean(sharp) - mean(sharp.slice(0, sharp.length - top))), 39],
    ];
    tail.forEach(([what, got, want]) => { if (got !== want) fail(`Lesson P says Reference Set 2's ${what} is about ${want}; the csv gives ${got}`); });
    // The rates four more fallbacks quote, each read out of the exercise's own words so that neither the prose nor the csv can move alone
    const rate = (s) => s.filter(kept).length / s.length, focal = (r) => parseFloat(r[idx("focal_mm")]);
    const bySharp = rows.filter(r => isFinite(parseFloat(r[idx("sharpness")]))).sort((a, b) => a[idx("sharpness")] - b[idx("sharpness")]);
    const deciles = Array.from({ length: 10 }, (_, i) => rate(bySharp.slice(Math.floor(i * bySharp.length / 10), Math.floor((i + 1) * bySharp.length / 10))));
    const quoted = [
      // lesson, the exercise's words with the number in brackets, what it is, the csv's figure, tolerance
      ["E", /keep rate of about ([\d.]+)/, "the keep rate", rate(rows), 0.00005],
      ["I", /about one frame in (\d+) between 50 and 150 mm/, "frames to a keeper between 50 and 150 mm", 1 / rate(rows.filter(r => focal(r) >= 50 && focal(r) <= 150)), 30],
      ["I", /about one in (\d+) beyond 300 mm/, "frames to a keeper beyond 300 mm", 1 / rate(rows.filter(r => focal(r) > 300)), 0.51],
      ["J", /an average of (\d+) frames per outing/, "the mean frames per outing", rows.length / outings.size, 0.5],
      ["M", /between about ([\d.]+) and [\d.]+ with no trend/, "the lowest keep rate in a sharpness decile", Math.min(...deciles), 0.00005],
      ["M", /between about [\d.]+ and ([\d.]+) with no trend/, "the highest keep rate in a sharpness decile", Math.max(...deciles), 0.00005],
    ];
    quoted.forEach(([id, re, what, got, tol]) => { const m = LESSONS.find(l => l.id === id).exercise.match(re);
      if (!m) fail(`Lesson ${id}'s exercise no longer quotes ${what}; update the pattern in tools/check.js with the prose`);
      else if (Math.abs(got - Number(m[1])) > tol) fail(`Lesson ${id}'s exercise gives ${what} as ${m[1]}; the csv gives ${got.toFixed(got < 1 ? 5 : 1)}`); });
  }
}
// ---- Reference Set 3 -------------------------------------------------
// The same rule as Reference Set 2: a number in the prose is checked against
// what produces it. This set carries a predictor as well as a verdict, so the
// figures quoted are a confusion matrix and a paired table, not just counts.
{
  const csv3 = path.join(root, "data", "reference-set-3.csv");
  if (!fs.existsSync(csv3)) fail("data/reference-set-3.csv is missing, and the case page and six exercises quote it");
  else {
    const split = (line) => { // the album column contains commas, so fields may be quoted
      const out = []; let cur = "", q = false;
      for (const ch of line) {
        if (ch === '"') { q = !q; continue; }
        if (ch === "," && !q) { out.push(cur); cur = ""; continue; }
        cur += ch;
      }
      out.push(cur); return out;
    };
    const lines = fs.readFileSync(csv3, "utf8").trim().split(/\r?\n/);
    const head = split(lines[0]);
    const rows = lines.slice(1).map(l => Object.fromEntries(split(l).map((v, i) => [head[i], v])));
    const yes = (r, k) => r[k] === "1";
    const truth = (r) => yes(r, "assigned"), A = (r) => yes(r, "rule_a"), B = (r) => yes(r, "rule_b");
    const count = (f) => rows.filter(f).length;
    const labels = [...new Set(rows.map(r => r.label))];
    const recallOf = (label) => { const s = rows.filter(r => r.label === label);
      const tp = s.filter(r => truth(r) && A(r)).length, fn = s.filter(r => truth(r) && !A(r)).length;
      return tp + fn ? tp / (tp + fn) : null; };
    const recalls = labels.map(recallOf).filter(x => x !== null);
    const tpA = count(r => truth(r) && A(r)), fnA = count(r => truth(r) && !A(r));
    const bin = (lo, hi) => { const s = rows.filter(r => +r.score >= lo && +r.score < hi);
      return s.length ? s.filter(truth).length / s.length : null; };
    const facts = [
      ["photo-label pairs", rows.length, 6086],
      ["photographs", new Set(rows.map(r => r.slug)).size, 179],
      ["labels", labels.length, 34],
      ["assigned pairs", count(truth), 398],
      ["rule A true positives", tpA, 100],
      ["rule A false positives", count(r => !truth(r) && A(r)), 30],
      ["rule A false negatives", fnA, 298],
      ["discordant pairs", count(r => (A(r) === truth(r)) !== (B(r) === truth(r))), 82],
      ["pairs only rule A gets right", count(r => A(r) === truth(r) && B(r) !== truth(r)), 52],
      ["pairs only rule B gets right", count(r => B(r) === truth(r) && A(r) !== truth(r)), 30],
      ["labels rule A always finds", recalls.filter(x => x === 1).length, 6],
      ["labels rule A never finds", recalls.filter(x => x === 0).length, 16],
    ];
    facts.forEach(([what, got, want]) => { if (got !== want) fail(`the course says Reference Set 3 has ${want} ${what}; the csv has ${got}`); });
    const rates = [
      ["micro recall", tpA / (tpA + fnA), 0.251],
      ["macro recall", recalls.reduce((a, b) => a + b, 0) / recalls.length, 0.316],
      ["the rate in the zero-score bin", bin(0, 0.01), 0.046],
      ["the rate in the part-score bin", bin(0.01, 0.99), 0.359],
      ["the rate in the full-score bin", bin(0.99, 1.01), 0.761],
    ];
    rates.forEach(([what, got, want]) => {
      if (got === null || Math.abs(got - want) > 0.0005) fail(`the course says Reference Set 3's ${what} is ${want}; the csv gives ${got === null ? "an empty bin" : got.toFixed(4)}`);
    });
  }
}

// ---- plain words on the gentle pages ---------------------------------
// The gentle pages tell the worked example in words, and a number in words is
// still a number. These are the ones a reader is most likely to carry away,
// pinned like Lesson P's tail facts: each phrase must be on its lesson's
// words-first page, and the value it stands for must sit within a tolerance of
// what that lesson's calculator gives at its defaults. Deliberately a short
// list, not a sweep of every digit, because words round on purpose.
if (BOOK) {
  const { LESSONS, S } = BOOK;
  const at = (id) => { const l = LESSONS.find(x => x.id === id); const c = l && l.calc;
    return c ? c.compute(Object.fromEntries(c.inputs.map(x => [x[0], x[2]]))) : null; };
  const words = [
    // lesson, phrase, what it stands for, the value it means, tolerance, the calculator's figure
    ["A", "one time in five", "the chance of a gap that big from an unchanged system", 0.2, 0.03, (r) => 2 * (1 - S.Phi(r.z))],
    ["E", "one time in four", "the power at 500 frames a side", 0.25, 0.03, (r) => r.power],
    ["O", "seven per cent", "the ceiling after forty clean tries", 0.07, 0.005, (r) => r.upper],
    ["P", "nine minutes and fifty-four seconds", "the mean with the outlier in, in minutes", 9 + 54 / 60, 0.5 / 60, (r) => r.meanWith],
    ["Q", "about 81 in 100", "the corrected figure", 0.81, 0.005, (r) => r.corrected],
  ];
  words.forEach(([id, phrase, what, want, tol, of]) => {
    const l = LESSONS.find(x => x.id === id), r = at(id);
    if (!l || !r) { fail(`Lesson ${id}'s words-first page is pinned here, and the lesson or its calculator is missing`); return; }
    if (!String(l.gentle).includes(phrase)) { fail(`Lesson ${id}'s words-first page no longer says "${phrase}" for ${what}; update the pin with the prose`); return; }
    const got = of(r);
    if (typeof got !== "number" || Math.abs(got - want) > tol) fail(`Lesson ${id}'s words-first page says "${phrase}" for ${what}; the calculator gives ${typeof got === "number" ? got.toFixed(4) : got}`);
  });
}

// ---- the second cases ------------------------------------------------
// `expect` holds a calculator to the worked example at its default inputs,
// and to the example part of the prose. The prose quotes the calculators
// well beyond that: the contrast case inside an example (405 of 500), a
// pitfall's slice (48 of 50), a diagnostic's answer, an exam's reason, and
// the cases a calculator's own note or a figure's caption invites ("Try
// 1,000 rows in 6 clusters", "Enter d = −0.03"). A reader who types one of
// those in sees the calculator's number beside the prose's, and one of them
// runs a branch the defaults never reach (Lesson O's bound once a failure has
// got through), so until 14 November 2026 nothing in CI had ever run that
// branch for its answer. Each row below is one
// such figure: the phrase must be in the part named, and the lesson's own
// calculator, at the inputs the prose states, must give it. A plain number
// is held to its own decimals, and has to stand in the prose as a whole
// number (152 is not found inside 1,152); a phrase that rounds in words
// ("about ten per cent") is held to the value it means, within a tolerance.
// The rows at the defaults are outputs `expect` does not name, or figures
// quoted in a part other than the example. Like the list
// above it is chosen, not swept: the figures a reader can reproduce on the
// page, and no digit that the calculator does not produce.
if (BOOK) {
  const { LESSONS, EXAMS, fmt } = BOOK;
  const lesson = (id) => LESSONS.find(x => x.id === id);
  const run = (id, over) => { const c = lesson(id).calc; return c.compute({ ...Object.fromEntries(c.inputs.map(x => [x[0], x[2]])), ...over }); };
  // where a phrase sits: a part by its key, "diagnostic q" or "diagnostic a", or "exam 3" for the third question and its reason
  const textOf = (l, where) => {
    const exam = /^exam (\d+)$/.exec(where);
    if (exam) { const x = (EXAMS[l.id] || [])[exam[1] - 1]; return x ? `${x.q}\n${x.why}` : null; }
    if (where === "diagnostic q" || where === "diagnostic a") return l.diagnostic ? l.diagnostic[where.slice(-1)] : null;
    return typeof l[where] === "string" ? l[where] : null;
  };
  const second = [
    // lesson, part, inputs away from the defaults, phrase in the prose, what it is, the calculator's figure (an output's key, or a function of the result), then for a rounded phrase the value it means and the tolerance
    ["A", "example", {}, "−0.017", "the low end of the interval for the difference", "lo"],
    ["A", "example", {}, "0.077", "the high end of the interval for the difference", "hi"],
    ["A", "diagnostic a", { kA: 57, nA: 60, kB: 54, nB: 60 }, "0.028", "the standard error of 0.95 on 60 rows", "seA"],
    ["A", "diagnostic a", { kA: 57, nA: 60, kB: 54, nB: 60 }, "0.039", "the standard error of 0.90 on 60 rows", "seB"],
    ["A", "diagnostic a", { kA: 57, nA: 60, kB: 54, nB: 60 }, "about one standard error", "the five-point gap on the 60-row slice", "z", 1, 0.1],
    ["B", "example", { k: 405, n: 500 }, "0.773", "Wilson's low for 405 of 500", "wilsonLo"],
    ["B", "example", { k: 405, n: 500 }, "0.842", "Wilson's high for 405 of 500", "wilsonHi"],
    ["B", "pitfall", { k: 48, n: 50 }, "0.906", "Wald's low for 48 of 50", "waldLo"],
    ["B", "pitfall", { k: 48, n: 50 }, "1.014", "Wald's high for 48 of 50", "waldHi"],
    ["B", "exam 1", {}, "0.714", "Wald's low for 9 of 10", "waldLo"],
    ["B", "exam 1", {}, "1.086", "Wald's high for 9 of 10", "waldHi"],
    ["D", "maths", {}, "1.23", "the odds ratio", "orat"],
    ["D", "example", {}, "1.23", "the odds ratio", "orat"],
    ["D", "pitfall", { pA: 0.36, pB: 0.30 }, "20% improvement", "the relative difference from 0.30 to 0.36", "rel", 0.20, 0.0005],
    ["E", "example", { pB: 0.79 }, "946", "the rows per arm for a five-point drop", "nNeed"],
    ["E", "diagnostic a", { pA: 0.30, pB: 0.45 }, "roughly 165", "the barred frames per arm for 0.30 against 0.45", "nNeed", 165, 3],
    ["F", "diagnostic q", { b: 8, c: 2 }, "3.6", "McNemar's statistic for 8 against 2", "chi"],
    ["F", "diagnostic q", { b: 8, c: 2 }, "0.06", "the approximate p for 8 against 2", "p"],
    ["F", "diagnostic q", { b: 8, c: 2 }, "0.11", "the exact p for 8 against 2", "pExact"],
    ["F", "exam 2", {}, "4.09", "McNemar's statistic for 35 against 20", "chi"],
    ["F", "exam 2", {}, "0.043", "its p", "p"],
    ["H", "example", {}, "0.892", "Folder recall", "rFolder"],
    ["H", "example", {}, "0.750", "Keeper recall", "rKeeper"],
    ["H", "example", {}, "0.600", "Near-miss recall", "rNear"],
    ["I", "example", {}, "27% larger", "the weighted standard error against a set of 500 drawn 200 and 300", (r) => r.seW / run("I", { n1: 200, n2: 300 }).seW - 1, 0.27, 0.005],
    ["I", "example", {}, "37% larger", "the weighted standard error against the naive one", (r) => r.seW / r.seNaive - 1, 0.37, 0.005],
    ["I", "example", {}, "1.88", "the design effect of the weighting", "deff"],
    ["J", "example", {}, "12.5", "the rows per outing", "m"],
    ["J", "pitfall", { n: 1000, clusters: 6, rho: 0.3 }, "≈ 50", "the design effect of 1,000 rows in six projects", "deff", 50, 1],
    ["J", "pitfall", { n: 1000, clusters: 6, rho: 0.3 }, "about 20", "their effective size", "neff", 20, 0.5],
    ["J", "pitfall", { n: 1000, clusters: 6, rho: 0.3 }, "a factor of seven", "how far the row-count intervals are off", "factor", 7, 0.2],
    ["J", "diagnostic a", { n: 500, clusters: 10 }, "10.8", "the design effect of ten outings of fifty", "deff"],
    ["J", "diagnostic a", { n: 500, clusters: 10 }, "46", "their effective size", "neff"],
    ["J", "diagnostic a", { n: 500, clusters: 50 }, "2.8", "the design effect of fifty outings of ten", "deff"],
    ["J", "diagnostic a", { n: 500, clusters: 50 }, "179", "their effective size", "neff"],
    ["J", "exam 2", {}, "152", "the effective sample size", "neff"],
    ["K", "exam 2", {}, "0.818", "the pooled accuracy", "pooled"],
    ["L", "example", { d: -0.03 }, "−0.054", "the lower bound at the worked example's own sign", "lcb"],
    ["L", "example", { d: -0.03 }, "−0.006", "the upper bound at the worked example's own sign", "ucb"],
    ["L", "exam 2", {}, "0.006", "the lower bound", "lcb"],
    ["N", "maths", {}, "≈ 0.001", "the per-check α that Bonferroni gives", "bonf", 0.001, 0.0001],
    ["N", "exam 1", {}, "0.93", "the chance of a false alarm in a year", "famAlarm"],
    ["O", "maths", { k: 1 }, "about ten per cent", "the ceiling once one of forty has got through", "upper", 0.10, 0.01],
    ["O", "example", { k: 1 }, "about ten per cent", "the ceiling once one of forty has got through", "upper", 0.10, 0.01],
    ["O", "diagnostic a", { n: 100 }, "0.030", "the ceiling after a hundred clean tries", "upper"],
    ["O", "exam 1", {}, "0.072", "the ceiling after forty clean tries", "upper"],
    ["P", "example", {}, "without it, 4.00", "the mean with the outlier out", "meanWithout", 4, 0.005],
    ["P", "example", {}, "median stays at 4.00", "the median", "median", 4, 0.005],
    ["Q", "example", {}, "0.870", "the judge's rate on the sample", "qSample"],
    ["Q", "example", { a: 161, b: 3, c: 3, d: 33 }, "about 820", "what the two hundred are worth with six disagreements, split evenly, and the photographer's 164 unchanged", "worth", 820, 5],
    ["Q", "exam 2", {}, "0.810", "the corrected estimate", "corrected"],
  ];
  const stated = (over) => Object.keys(over).length ? "at " + Object.entries(over).map(([k, v]) => `${k} = ${v}`).join(", ") : "at its defaults";
  second.forEach(([id, where, over, phrase, what, of, means, tol]) => {
    const l = lesson(id), text = l && textOf(l, where);
    if (!l || !l.calc || text === null) { fail(`Lesson ${id}'s ${where} is pinned as a second case, and the lesson, its calculator or that part is missing`); return; }
    // a plain number has to stand alone: no digit, point or comma before it, no digit or decimal after
    const there = means === undefined
      ? new RegExp("(?<![\\d.,])" + phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!\\d|[.,]\\d)").test(text)
      : text.includes(phrase);
    if (!there) { fail(`Lesson ${id}'s ${where} no longer says "${phrase}" for ${what}; update the pin in tools/check.js with the prose`); return; }
    let got; try { const r = run(id, over); got = typeof of === "function" ? of(r) : r[of]; } catch (e) { fail(`Lesson ${id}'s calculator threw ${stated(over)}: ${e.message}`); return; }
    if (typeof got !== "number" || !isFinite(got)) { fail(`Lesson ${id}'s ${where} says "${phrase}" for ${what}; the calculator gives no number ${stated(over)}`); return; }
    if (means === undefined) { // a plain number, held to the decimals it is printed with
      const want = phrase.replace(/−/g, "-").replace(/,/g, ""), d = (want.split(".")[1] || "").length;
      if (fmt(got, d) !== want) fail(`Lesson ${id}'s ${where} says ${phrase} for ${what}; the calculator gives ${fmt(got, d + 2)} ${stated(over)}`);
    } else if (Math.abs(got - means) > tol) fail(`Lesson ${id}'s ${where} says "${phrase}" for ${what}; the calculator gives ${fmt(got, 4)} ${stated(over)}`);
  });
}

// ---- the numbers no calculator produces ------------------------------
// The two sections above hold the prose to the calculators. A few numbers
// have no calculator behind them: Lesson H's Simpson table, the columns of a
// table whose rows are typed into a calculator as its defaults, and the
// panels of a figure that use an example's fixed numbers rather than the
// calculator's. Until 26 December 2026 those were read by hand, and one had
// been wrong on the page since 28 September: the consistency pass moved
// Lesson D's barred frames from 20 a month to 40 in the example and in both
// captions, and the picture between them still drew 20 and 0.6. Each is held
// here to its own arithmetic, to its own lesson's calculator defaults, or to
// its own lesson's prose. Nothing here compares one lesson with another:
// whether Reference Set 1 has one truth across the lessons is a separate
// matter, and CLAUDE.md records where it stands.
if (BOOK) {
  const { LESSONS, fmt } = BOOK;
  const lesson = (id) => LESSONS.find(x => x.id === id);
  const num = (s) => Number(String(s).replace(/−/g, "-").replace(/,/g, ""));
  const places = (s) => (String(s).split(".")[1] || "").length;
  const defaults = (l) => Object.fromEntries(l.calc.inputs.map(x => [x[0], x[2]]));
  // the rows of the table in a lesson's example that opens with this header, down to the first line that is not a row
  const under = (id, head) => { const lines = lesson(id).example.split("\n"), cells = (x) => x.split("|").slice(1, -1).map(c => c.trim());
    const at = lines.findIndex(x => x.startsWith("|") && cells(x).join("|") === head.join("|"));
    if (at < 0) { fail(`Lesson ${id}'s example has lost the table headed ${head.filter(Boolean).join(", ")}; update tools/check.js with the prose`); return []; }
    const rows = []; for (let i = at + 1; i < lines.length && lines[i].startsWith("|"); i++) rows.push(cells(lines[i]));
    return rows; };

  // Lesson H's Simpson table: every cell divides, the pooled cells are the strata added up, and the ranking does reverse
  const cell = (s) => { const m = /^(\d+)\/(\d+) = ([\d.]+)$/.exec(s); if (!m) { fail(`Lesson H's Simpson table has a cell that is not a count over a count and its rate: ${s}`); return { k: NaN, n: NaN }; }
    if (fmt(m[1] / m[2], places(m[3])) !== m[3]) fail(`Lesson H's Simpson table says ${s}; it is ${fmt(m[1] / m[2], 4)}`);
    return { k: +m[1], n: +m[2] }; };
  const simpson = Object.fromEntries(under("H", ["", "Safari", "Home ground", "Pooled"]).map(r => [r[0], r.slice(1).map(cell)]));
  const read = (r) => r && r.every(c => c.n > 0); // a cell that did not parse has been reported above, and says nothing about the sums
  for (const id of ["A", "B"]) { const r = simpson[id]; if (!r) { fail(`Lesson H's Simpson table has no row ${id}`); continue; }
    if (read(r) && (r[0].k + r[1].k !== r[2].k || r[0].n + r[1].n !== r[2].n)) fail(`Lesson H's Simpson table: row ${id}'s pooled cell is not its two strata added up`); }
  if (read(simpson.A) && read(simpson.B)) { const better = simpson.A.map((a, i) => simpson.B[i].k / simpson.B[i].n - a.k / a.n);
    if (!(better[0] > 0 && better[1] > 0 && better[2] < 0)) fail("Lesson H's Simpson table no longer reverses: B should lead in both strata and trail pooled"); }

  // the tables whose rows are a calculator's defaults: the counts are the inputs, and the last column is their ratio
  const counted = [["H", ["Class", "True rows", "Recovered", "Recall"], ["Folder", "Keeper", "Near miss", "Barred"]],
    ["M", ["Stated confidence", "Rows", "Correct", "Observed accuracy"], ["0.1", "0.3", "0.5", "0.7", "0.9"]]];
  counted.forEach(([id, head, names]) => { const d = defaults(lesson(id)), rows = under(id, head);
    if (rows.length && rows.map(r => r[0]).join() !== names.join()) fail(`Lesson ${id}'s table no longer lists ${names.join(", ")} in that order`);
    else rows.forEach((r, i) => { const n = d[`n${i + 1}`], k = d[`k${i + 1}`];
      if (num(r[1]) !== n || num(r[2]) !== k) fail(`Lesson ${id}'s table has ${r[2]} of ${r[1]} for ${r[0]}; its calculator starts from ${k} of ${n}`);
      if (fmt(num(r[2]) / num(r[1]), places(r[3])) !== r[3]) fail(`Lesson ${id}'s table says ${r[3]} for ${r[0]}; ${r[2]} of ${r[1]} is ${fmt(num(r[2]) / num(r[1]), 4)}`); }); });

  // Lesson G's twelve outings: the last column is the calculator's list, and A minus B to the rounding of a third printed to two decimals
  { const rows = under("G", ["Outing", "A", "B", "d = A − B"]), diffs = String(defaults(lesson("G")).diffs).split(",").map(Number);
    if (rows.length !== diffs.length) fail(`Lesson G's table has ${rows.length} outings and its calculator ${diffs.length} differences`);
    else rows.forEach((r, i) => {
      if (num(r[3]) !== diffs[i]) fail(`Lesson G's table says d = ${r[3]} for outing ${r[0]}; its calculator starts from ${diffs[i]}`);
      if (Math.abs(num(r[1]) - num(r[2]) - num(r[3])) > 0.0101) fail(`Lesson G's table says ${r[1]} − ${r[2]} = ${r[3]} for outing ${r[0]}`); });
    const WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
    const zeros = diffs.filter(x => x === 0).length, m = /(\w+) of the (\w+) differences are zero/.exec(lesson("G").example);
    if (!m) fail("Lesson G's example no longer says how many of its differences are zero; update the pattern in tools/check.js with the prose");
    else if (m[1] !== WORDS[zeros] || m[2] !== WORDS[diffs.length]) fail(`Lesson G's example says ${m[1]} of the ${m[2]} differences are zero; its calculator's list has ${zeros} of ${diffs.length}`); }

  // Lesson D's second row, the barred class: the example's volume and product, and the figure that draws them
  { const l = lesson("D"), d = defaults(l), r = l.calc.compute(d);
    const m = /at about (\d+) barred frames a month \((\d+)% of the ([\d,]*\d)[^)]*\), is ([\d.]+) more barred frames a month/.exec(l.example);
    if (!m) fail("Lesson D's example no longer states the barred volume and its product; update the pattern in tools/check.js with the prose");
    else {
      if (num(m[3]) !== d.vol || Math.round(num(m[2]) / 100 * d.vol) !== num(m[1])) fail(`Lesson D's example says ${m[1]} barred frames a month is ${m[2]}% of ${m[3]}; its calculator starts from ${d.vol} rows a month`);
      if (fmt(r.abs * num(m[1]), 1) !== m[4]) fail(`Lesson D's example says ${m[4]} more barred frames a month; ${fmt(r.abs, 3)} of ${m[1]} is ${fmt(r.abs * num(m[1]), 2)}`);
      const box = l.figure.draw(d, r).rows[1].boxes[1];
      if (box.text !== `${m[4]} barred frames` || box.sub !== `× ${m[1]} barred a month`) fail(`Lesson D's figure draws "${box.text}, ${box.sub}" where its example says ${m[4]} from ${m[1]} a month`);
      if (!l.figure.caption.includes(`the example's ${m[1]} barred frames a month`)) fail(`Lesson D's figure caption no longer names the example's ${m[1]} barred frames a month`); } }

  // Lesson N's two mosaics: the shares and rates the example states, and the overall line they average to
  { const l = lesson("N"), d = defaults(l), specs = l.figure.draw(d, l.calc.compute(d));
    const m = /macro frames were (\d+)% of the week against (\d+)% at baseline, and the Keeper rate within macro \(([\d.]+)\) and within the rest \(([\d.]+)\)/.exec(l.example);
    if (!m) fail("Lesson N's example no longer states the macro shares and rates; update the pattern in tools/check.js with the prose");
    else [["baseline", m[2], d.p0], ["this month's", m[1], d.k / d.n]].forEach(([which, share, overall], i) => { const { bars, ylines } = specs[i], w = num(share) / 100;
      const drawn = [bars[0].width, bars[1].width, bars[0].value, bars[1].value], said = [w, 1 - w, num(m[3]), num(m[4])];
      if (drawn.some((x, j) => Math.abs(x - said[j]) > 1e-9) || !bars[0].sub.startsWith(`${share}%`) || !bars[1].sub.startsWith(`${100 - num(share)}%`)) fail(`Lesson N's ${which} mosaic does not draw the shares and rates its example states`);
      const line = fmt(w * num(m[3]) + (1 - w) * num(m[4]), 2);
      if (line !== fmt(overall, 2) || line !== fmt(ylines[0].y, 2) || ylines[0].label !== `overall ${line}`) fail(`Lesson N's ${which} mosaic averages to ${line}; it draws "${ylines[0].label}" and the calculator starts from ${fmt(overall, 3)}`); }); }

  // Lesson L's "about N more paired frames": what brings the lower bound up to δ gain, the standard error shrinking with the root of the count from Reference Set 1's 500
  { const l = lesson("L"), d = defaults(l), m = /about (\d+) more paired frames would settle it/.exec(l.example);
    const more = 500 * (d.se * 1.645 / (d.d - d.dGain)) ** 2 - 500;
    if (!m) fail("Lesson L's example no longer says how many more paired frames would settle it; update the pattern in tools/check.js with the prose");
    else if (Math.abs(more - num(m[1])) > 15) fail(`Lesson L's example says about ${m[1]} more paired frames; the lower bound reaches δ gain after ${fmt(more, 0)}`); }
}

// ---- every calculator answers at the edges of its own inputs --------
// A calculator's inputs declare a minimum and a maximum, and a reader can
// type either. At each one (the others at their defaults), and with every
// input at its minimum and at its maximum, the calculator and its figure
// have to come back within a budget, because the page runs them on every
// keystroke and a slow one freezes the tab. Found on 7 November 2026 by a
// read of the figures in a real browser: Lesson B's exact interval took
// eighteen seconds at a thousand rows and Lesson C's bootstrap six at ten
// thousand, Lesson F's exact McNemar nineteen at ten thousand discordant
// rows, each from a loop that grew with the count typed. Each edge runs
// inside the VM with a timeout, so a loop that never comes back fails by
// name here instead of leaving the CI job hanging. The budget is loose on
// purpose (the slowest edge that remains, Lesson C's bootstrap with forty
// million rows in every cell, takes about five seconds here); what it
// refuses is the loop that never comes back. A figure may decline to
// draw, as Lesson A's does when an accuracy is 0 or 1, and the page says
// so in its place; it may not hang.
if (BOOK) {
  const { LESSONS } = BOOK;
  const BUDGET = 10000;
  const edge = "(() => { const l = LESSONS.find(x => x.id === __edge.id); const v = __edge.v; let r; try { r = l.calc.compute(v); } catch (e) { return; }"
    + " try { FIG.render(l.figure.draw(v, r), l.figure.title); } catch (e) { /* declining to draw is allowed */ } })()";
  LESSONS.forEach(l => {
    const c = l.calc; if (!c || !l.figure) return;
    const numeric = c.inputs.filter(i => i[3] !== null);
    const defaults = Object.fromEntries(c.inputs.map(i => [i[0], i[2]]));
    const edges = [];
    numeric.forEach(i => { edges.push([`${i[0]} at its minimum`, { ...defaults, [i[0]]: i[3] }]); edges.push([`${i[0]} at its maximum`, { ...defaults, [i[0]]: i[4] }]); });
    edges.push(["every input at its minimum", { ...defaults, ...Object.fromEntries(numeric.map(i => [i[0], i[3]])) }]);
    edges.push(["every input at its maximum", { ...defaults, ...Object.fromEntries(numeric.map(i => [i[0], i[4]])) }]);
    edges.forEach(([where, v]) => {
      ctx.__edge = { id: l.id, v };
      const t0 = Date.now(); let timedOut = false;
      try { vm.runInContext(edge, ctx, { timeout: BUDGET }); }
      catch (e) { timedOut = !!(e && e.code === "ERR_SCRIPT_EXECUTION_TIMEOUT"); fail(timedOut ? `lesson ${l.id}: the calculator had not answered after ${BUDGET / 1000} s with ${where}; the page would freeze` : `lesson ${l.id}: the edge run itself failed with ${where}: ${e.message}`); }
      const ms = Date.now() - t0;
      if (ms > BUDGET && !timedOut) fail(`lesson ${l.id}: the calculator took ${(ms / 1000).toFixed(1)} s with ${where}; the page would freeze`);
    });
  });
  delete ctx.__edge;
}

// ---- the page's own count of its lessons -----------------------------
// Three places on the page write the number of lessons out in words rather
// than reading LESSONS.length: the description a search engine or a link
// preview shows, the home page's intro, and the first line of the leaders
// page. check-docs.js pins the README's count to the book; these are pinned
// here for the same reason, after the description said fourteen for five
// weeks with seventeen lessons on the page.
if (BOOK) {
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
    "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
  const counts = [
    ["the page's description", /(\w+) lessons with a live calculator each/],
    ["the home page's intro", /\n(\w+) lessons, each in the same nine parts/],
    ["the leaders page", /The (\w+) questions behind the lessons/],
  ];
  counts.forEach(([where, re]) => { const m = html.match(re);
    if (!m) { fail(`${where} no longer says how many lessons there are; update the pattern in tools/check.js with the prose`); return; }
    const n = WORDS.indexOf(m[1].toLowerCase());
    if (n !== BOOK.LESSONS.length) fail(`${where} says ${m[1]} lessons; the book has ${BOOK.LESSONS.length}`); });
}

// ---- repository files named on the page ------------------------------
// The page served from GitHub Pages is index.html alone, so a file the
// prose names (the two csv files sixteen of the seventeen fallback exercises
// rest on, the keeper model's page) can be reached from the page only if
// its name is a link. The engine renders a whole code span that is a path
// under data/, examples/ or tools/ as a link into the repository at
// SITE.source. Held here: the engine still does that, and leaves a formula
// and a command alone; every such path in the book is a file or a folder
// that exists, so a file renamed or removed fails by name instead of
// leaving a dead link on the page; the case page links every csv in data/;
// and the footer's Source link and SITE.source are one address.
if (BOOK) {
  const { SITE, CASE, md } = BOOK;
  const src = SITE.source;
  if (typeof src !== "string" || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(src)) fail("SITE.source is not the repository's address");
  else {
    const file = md("the rows are in `data/reference-set-2.csv`"), folder = md("the `examples/` folder");
    if (!file.includes(`<a href="${src}/blob/main/data/reference-set-2.csv"><code>data/reference-set-2.csv</code></a>`)) fail("the engine no longer renders a repository file named in the prose as a link to it");
    if (!folder.includes(`<a href="${src}/tree/main/examples/"><code>examples/</code></a>`)) fail("the engine no longer renders a repository folder named in the prose as a link to it");
    if (md("`SE = s/√n`, or `node tools/check.js`, or `x/n`").includes("href=")) fail("the engine links a formula or a command; only a whole code span that is a repository path is a link");
    const strings = (v) => typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
    const named = new Set();
    for (const key of Object.keys(BOOK)) // every literal the book exports; a function carries no prose
      for (const s of strings(BOOK[key])) for (const m of s.matchAll(/`((?:data|examples|tools)\/[\w.\/-]*)`/g)) named.add(m[1]);
    for (const p of named) {
      const at = path.join(root, p);
      if (!fs.existsSync(at)) fail(`the page names ${p} and links it, and the repository has no such ${p.endsWith("/") ? "folder" : "file"}`);
      else if (fs.statSync(at).isDirectory() !== p.endsWith("/")) fail(`the page names ${p}: a folder is written with its closing slash and a file without one, since the link is built from that`);
    }
    const caseBody = md(CASE.body);
    for (const f of fs.readdirSync(path.join(root, "data")).filter(f => f.endsWith(".csv")))
      if (!caseBody.includes(`href="${src}/blob/main/data/${f}"`)) fail(`the case page does not link data/${f}, so a reader of the hosted page has no way to it`);
    const footer = (html.match(/<footer>[\s\S]*?<\/footer>/) || [""])[0];
    if (!footer.includes(`<a href="${src}">Source</a>`)) fail("the footer's Source link and SITE.source are not the same address");
  }
}

// ---- the page is one file with no network --------------------------
if (/<script[^>]+src=/i.test(html) || /fetch\(|XMLHttpRequest|<link[^>]+href="(https?:|\/\/)/i.test(html)) fail("index.html reaches for the network");
if (!/WORLD DATA/.test(html) || !/ENGINE/.test(html)) fail("index.html has lost its two section markers");

// ---- the replaced name never appears ---------------------------------
// The case replaced a real framework whose name is not to appear in this
// repository. The name is assembled here so this file does not contain it.
const banned = String.fromCharCode(70, 82, 71);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  if (e.name === ".git" || e.name === "node_modules") return [];
  const p = path.join(dir, e.name); return e.isDirectory() ? walk(p) : [p]; });
for (const f of walk(root)) {
  if (path.resolve(f) === path.resolve(__filename)) continue;
  const text = fs.readFileSync(f, "utf8");
  if (new RegExp("\\b" + banned + "\\b").test(text)) fail(`${path.relative(root, f)} uses the replaced name`);
}

// ---- report ---------------------------------------------------------
if (problems.length) { console.error("check failed:\n  " + problems.join("\n  ")); process.exit(1); }
const n = BOOK ? BOOK.LESSONS.length : 0;
console.log(`ok: ${n} lessons, every calculator reproduces its worked example, every figure draws, ${BOOK ? BOOK.CARDS.length : 0} cards, ${BOOK ? BOOK.GLOSSARY.length : 0} glossary entries, one file, no network, no replaced name`);
