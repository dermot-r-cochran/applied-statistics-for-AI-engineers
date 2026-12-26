# Applied Statistics for AI Engineers

## Why Statistics Matters for AI Engineering

AI engineers make decisions based on evidence:

Is a new model actually better?
Is a prompt change meaningful?
Is an evaluation result reliable?
Do we have enough data to justify a release?

Without statistical reasoning, it is easy to mistake random variation for genuine improvement.

This tutorial teaches the practical statistical concepts needed for AI evaluation, experimentation, benchmarking, and evidence-based engineering decisions. The focus is not advanced mathematics, but helping engineers reason correctly about uncertainty, measurement, and model quality.

A course in applied statistics for people who evaluate and ship AI
systems, in one file. Open `index.html` in any browser — no server, no
build, no dependencies, no network — or read it as served from `main` at
https://dermot-r-cochran.github.io/applied-statistics-for-AI-engineers/ ,
which is the same file and nothing else. Progress and the session note
are kept in that browser's localStorage only.

## What it is

Evaluation metrics and confidence intervals, and the reasoning that goes
with them. It is not about any AI framework, library or product; it is
about the statistics that decide whether a number from an evaluation run
means what it is being read to mean. One question runs through every
lesson: **is this a real change in the system, or something else** —
sampling variation, sampling bias, measurement error, a change in the
test set, a change in the class mix, drift, or an aggregation that hides
the story?

It is written for an experienced engineer who has met probability and
statistics before and has practical responsibility for evaluation
harnesses, metric pipelines and release decisions — whether what ships
is a trained model, a prompt sent to a hosted language model, or a
generative workflow chaining retrieval and several model calls. The
course treats all of these as *the system*: a reworded prompt, a model
version swapped behind an API and a retrained weight file are all
changes to be evaluated the same way. Generative systems add
nondeterministic outputs (repeated runs of one input are repeated
observations, Lesson J) and judged outputs (a rubric, a similarity score
or a model acting as judge is a measurement with its own error, Lessons K
and M), and the lessons say where. Foundations are
reactivated rather than taught from zero; every formula is derived far
enough to be re-derived; every assumption is stated; every worked
example is synthetic and says so, apart from two real companion datasets (see
**The case**, below).

## Two tracks

The start page asks four short calibration questions and one about
notation, and suggests a track. **Straight in** is each lesson's
nine parts, expert to expert. **Words first** is the same nine
parts with a plain-words page in front of each lesson first: the question
in everyday terms, the one idea, the worked example told in words with
the same numbers, an everyday version of it, and a picture of it. Nothing
is left out of the words-first track; it starts softer. (In the code the
two are still `standard` and `gentle`, so a saved preference survives
the naming.) The suggestion is only a suggestion, the track can be switched at
the top of any lesson, and either can be chosen without answering.

## The lessons

Seventeen, in the same nine parts each: the engineering question (with
the **business question** behind it first, in a decision-maker's words;
the **For leaders** page gathers the seventeen as the course's executive
summary), the
statistical principle, the essential mathematics, the assumptions, a
worked synthetic example with a live calculator seeded to it and a figure that
follows it, the common misreading, the application to the case, one
diagnostic question with a hidden answer, and one exercise. Each ends
with a four-question exam,
marked in the browser with a reason for every answer; the lessons page
keeps your best score per lesson and a scorecard for the course.

| | Lesson | The question |
| --- | --- | --- |
| A | Sampling distributions and standard error | Is a three-point gap a regression or two draws from one system? |
| B | Estimation and confidence intervals | What range is consistent with 9 of 10, and which formula says so? |
| C | Proportion and classification-metric uncertainty | Why is F1 on a rare class so much less certain than accuracy? |
| D | Effect sizes and practical significance | Who decides whether three points matter, and on what scale? |
| E | Hypothesis tests and statistical power | If the regression were real, would this evaluation have noticed? |
| F | Paired comparison of system versions | Both runs scored the same rows; does that change the answer? |
| G | Bootstrap and permutation methods | No formula was derived for this metric; what now? |
| H | Class imbalance and metric aggregation | How does 0.89 accuracy hide 3-in-10 recall on the class that matters? |
| I | Sampling bias, stratification and weighting | The set is 70% safari and production is 40%; what does the headline estimate? |
| J | Clustered and repeated observations | 500 frames from 40 outings: how many independent observations is that? |
| K | Test-set governance and reproducibility | Sixty rows were added and a label changed; whose drop is it? |
| L | Decision-oriented evaluation reporting | One page, one hour, one decision rule. |
| M | Confidence, calibration and combining scores | Does 0.9 mean nine in ten, and is the product the system's confidence? |
| N | Drift and monitoring | The weekly rate fell; what must be established before anyone touches the model? |
| O | Negative tests and counter-examples | Forty blank frames refused; how much does that prove, and what does one counter-example do? |
| P | Outliers and robustness | One sheet took four hours and the mean doubled; did the candidate get slower? |
| Q | The judge as an instrument | A second model scores every row and the expert decides some in passing; what is each worth, and how do they combine? |

Every lesson carries a **figure**: the worked example as a picture,
drawn by the page from the calculator's own numbers and redrawn whenever
an input changes, so the picture can never disagree with the text. The
two coin-toss humps of Lesson A, the frames of the confusion table, the
disagreements that carry a paired comparison, the mosaic that shows what
an average is made of, the zones a release decision falls into, the
reliability diagram: each is inline SVG with a caption, in words on the
words-first track and in the lesson's notation on the straight-in one,
and the check draws every one of them in CI. The home page carries one of its
own, which is the only figure here not about a statistical object: it
contrasts a test verdict with the four steps an evaluation
takes instead.

Alongside them: the **case** the examples follow, ten **core reasoning
rules**, ten **reference cards** (designing a metric as an instrument,
choosing a metric in six questions, the negative control set, the reference-set manifest, the
minimum-meaningful-effect statement, the comparability checklist, the
confidence semantics card, the one-page report, the diagnosis record,
the review checklist), a
**glossary**, a **further reading** page with the sources behind each
method (none of it required; the lessons derive what they use), and the
five-line **session note** every lesson ends with.

## The case

The examples follow one fictional system throughout, called
**Proofsheet**: an AI reviewer of photographic contact sheets, whose
per-frame verdicts, categories, notes, reasons, evidence and links are
scored against the photographer's own decisions. The name is the
darkroom's old word for a contact sheet and belongs to no product; the
system does not exist; every number about it is
synthetic. It was chosen because a contact sheet has exactly the
structure that makes evaluation statistics hard — rows inside documents
inside projects, rare positive classes, judges who disagree, a new
camera that changes the inputs without changing the system — and because
the domain needs no expertise to follow. A second, smaller example, an
AI reader of short-story drafts, appears where text similarity and
disagreeing editors need it. The case is described in full on the site's
**The case** page.

**Reference Set 2**, added 21 September 2026, is real: 12,713 frames from the author's own outings, with real exposure data and a real sharpness score, scored against which frames he actually kept (41 of them, 0.32%). There is still no reviewer — nothing scored these frames, real or fictional — so it is ground truth without a subject, offered for a reader's own arithmetic rather than used in any lesson's worked example. `data/reference-set-2.csv` has every row; the photographs themselves are not in the repository, only their rows, and the kept ones are on the author's site. Since 26 October 2026 one model does score them, outside the lessons: the keeper model in `examples/`, a delegate model a language model built and trained on these labels, with its results read on its own page.

**Reference Set 3**, added 22 September 2026, supplies the half Reference Set 2 lacks: a predictor. The author's own subject tags on 179 photographs, crossed with a 34-label vocabulary, give 6,086 (photo, label) pairs, 398 of which carry the subject; two deliberately crude rules read each photograph's alt text and guess. So it has real labels and a real system output, and the exercises of Lessons C, F, H, M, O and Q fall back to it. `data/reference-set-3.csv` holds the pairs, the verdict, both rules' guesses and a graded score; the alt text itself is not in the repository.

## Repository

- `index.html` — the whole site: a WORLD DATA section holding the
  lessons, case, rules, cards and glossary as plain literals, and an
  ENGINE section that renders them and runs the calculators.
- `data/reference-set-2.csv`, `data/reference-set-3.csv` — the two real
  companion datasets the exercises fall back to, both described on the
  site's **The case** page. Neither is loaded by the page, which keeps the
  no-network rule, and the hosted page is `index.html` alone, so that page
  links each csv to its file here: a link is the reader's to follow, not
  something the page fetches. The second is rebuilt by `tools/build-reference-set-3.js`
  from a sibling photography checkout — a local tool CI never runs.
- `examples/keeper-model.js` and `examples/keeper-model.md` — a worked
  delegate model: a small logistic regression on Reference Set 2, built
  and trained by a language model on the photographer's own decisions,
  with its calibration and shortlist results read honestly. Run it with
  `node examples/keeper-model.js`; it installs nothing.
- `tools/check.js` — the CI gate. It loads the script without a DOM and
  checks that every lesson has its nine parts, that every calculator
  reproduces the numbers its worked example quotes, that every figure
  draws from its calculator's defaults with a caption in words, that cards and
  glossary entries point at lessons, and that the page is one file with
  no network. Run it with `node tools/check.js`; it installs nothing.
- `tools/check-docs.js` — the documentation gate beside it: every
  relative link in a Markdown file resolves, no Markdown file has more
  than one front-matter block, and every count this README states (the
  lessons and their table, the rules, the cards, the exam and calibration
  lengths, the two reference sets' sizes) matches the book and the csv
  files. Run it with `node tools/check-docs.js`.
- `tools/check-page.js` — the page read without a browser. It runs the
  same script a second time against a stub document built from the
  page's own markup, then opens every view, and every lesson on both
  tracks, moves calculator inputs and holds the outputs and the figure
  to the calculator's own arithmetic, shows a diagnostic answer, sits
  every exam at the pass mark and below it, marks lessons read, answers
  the start page either side of its pass mark, writes and clears the
  session note, and reopens the page on the same browser store. Run it with
  `node tools/check-page.js`; it installs nothing.
- `.github/workflows/ci.yml` runs the three checks on every push and pull
  request; `pages.yml` serves `index.html` from GitHub Pages on every
  push to `main`.

What this README claims, and what proves it (a claim names its check or
says it has none):

- Nine parts in every lesson, a business question, a words-first page, a
  figure drawn from the calculator's defaults, an exam of at least four
  questions with a reason for every answer, every lesson pointing at
  another, and every mention of a lesson in the prose rendered as a link
  to it —
  `tools/check.js`, the *lessons* and *exams* sections.
- The figures each calculator's `expect` names are what it gives at its
  default inputs, and the worked example quotes each of them —
  `tools/check.js`, *calculator reproduces the worked example*. A chosen
  list of further figures the prose quotes from a calculator (an
  example's contrast case, a pitfall's slice, a diagnostic's answer, an
  exam's reason, the cases a calculator's note invites), at the defaults
  or at the inputs the prose states, is held to the calculator —
  `tools/check.js`, *the second cases*.
- Some of the numbers no calculator produces are held to their own
  arithmetic, to their lesson's calculator defaults or to their lesson's
  prose: Lesson H's Simpson table and its reversal; Lesson G's table of
  outings, Lesson H's per-class table and Lesson M's calibration table; the
  barred row of Lesson D's figure and the two mosaics of Lesson N's, which
  draw an example's fixed numbers; and how many more frames Lesson L's
  example says would settle it — `tools/check.js`, *the numbers no
  calculator produces*. Five figures the words-first pages give in words
  are held to their calculators, *plain words on the gentle pages*. Any
  other number in a lesson has no check unless a line below names one, and
  nothing checks that the lessons agree with one another about Reference
  Set 1.
- Every calculator comes back within ten seconds under Node at each
  input's minimum and maximum, and with every input at either end —
  `tools/check.js`, *every calculator answers at the edges of its own
  inputs*; a browser is slower than Node, and the seconds a calculator
  takes there are its own. That the figures lay out cleanly in a browser (no label cut
  or over another) has no check; it was read by hand on 7 November 2026,
  and `CLAUDE.md` records what was found.
- Every exercise offers a way through without an evaluation of your own,
  and a chosen list of the Reference Set 2 and 3 figures the exercises and
  the case quote is counted from the csv files — `tools/check.js`,
  *exercises* and *Reference Set 3*. Six of them are read out of the
  exercises' own words; the rest are written in the check beside the count,
  so a slip in the prose alone would pass. Lesson J's correlation for
  Reference Set 2, and the design effect and effective size that follow
  from it, depend on the estimator chosen and are not on the list.
- Ten rules, cards and glossary entries that point at lessons, a reading
  list that points at real lessons — `tools/check.js`, *rules, cards,
  glossary, session*.
- Every file of this repository the page names (the two csv files, the
  keeper model's page and folder, the tool that rebuilds Reference Set 3)
  is a link to it here, each of them exists, the case page links every csv
  in `data/`, and the footer's *Source* is the same address —
  `tools/check.js`, *repository files named on the page*; the case view
  carries the two csv links — `tools/check-page.js`, the *case* view. That
  the links answer on github.com has no check, because CI stays off the
  network; the five answered a request on 23 November 2026.
- One file, no network, no replaced name — `tools/check.js`, its last two
  sections, and the *one file* step of `.github/workflows/ci.yml`.
- The counts and the lesson table on this page — `tools/check-docs.js`;
  the page's own written-out count of its lessons, in its description,
  its intro and its leaders page — `tools/check.js`, *the page's own
  count of its lessons*.
- The keeper model's figures on its own page are the ones a run produces —
  `node examples/keeper-model.js --check`, a step of `.github/workflows/ci.yml`.
- Every view renders, and every lesson on both tracks; the sidebar lights
  the lesson open; a hash naming a part scrolls to it; a calculator's
  outputs and figure follow a changed input; the exam marks every answer
  right, wrong or unanswered with its reason, and passes at three of
  four and not at two; the start page suggests words first below its
  pass mark or on the self-report and straight in from the pass mark up;
  the track switches at the top of a lesson; no static view says *the
  gentle track* or *the standard track*, which are the code's keys, and
  the second button under a suggestion names the other track as the page
  does; and progress, best scores,
  the scorecard, the chosen track and the session note are kept in the
  browser's localStorage and survive reopening the page —
  `tools/check-page.js`, by the comment each section sits under.

The rules are the ones the author's other one-file tutorial repositories
follow: no dependencies, no build, no network, one reviewable file, never
rewritten programmatically. `CLAUDE.md` has the detail.

## Provenance

The repository began on 14 September 2026 from a coaching specification
drafted with an AI assistant, to keep a set of concepts from a work
discussion before they were lost. The specification's learner profile,
teaching approach, reasoning rules, method-selection guidance and
progression A–L are what this course implements; lessons M and N were
added for calibration and drift, which the specification's goals name
but its progression did not reach. Nothing in the repository describes
any real evaluation framework, dataset or organisation.

## Licence

Engine MIT (`LICENSE`); the lessons, case, cards and glossary CC BY 4.0
(`CONTENT-LICENSE.md`).
