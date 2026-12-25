# Present Value Visual Calculator

**[Click Here to Launch the Interactive Activity](https://financeprofessormckee.github.io/Present-Value-Calculator-Activity/)**

> **Status:** revised development version (November 2026), under review with David Friedman.
> Audited against WCAG 2.2 AA in December 2026 ([ACCESSIBILITY.md](ACCESSIBILITY.md)).
> It meets every Level A and AA criterion tested; screen readers were not tested.
> Review notes for this revision are in [REVIEW.md](REVIEW.md).

Make discounting and the addition of dated cash flows visible. Students edit receipts and outflows, move payments earlier or later, and change the annual rate. Outlined bars show face amounts; hatched bars show present values. A table, signed totals, and a worked formula give the same results numerically. This revision adds an experiment lab: fitted or full timelines, a scale hold, saved comparisons, edit history, optional net-PV sensitivity, prediction prompts, CSV export, and a printable worksheet.

## Educator Guide: Classroom Integration

This activity is a browser adaptation of Proposal 24 in David Friedman's
[Living Paper](http://daviddfriedman.com/Living_Paper/living_paper.htm) catalog of teaching programs
([original program descriptions](http://daviddfriedman.com/Living_Paper/Program_Descriptions/program_descriptions.htm)).

### The Economic Model

* **Discounting:** PV = amount / (1 + r)^year, whole years 0–30, annual rates 0–25%.
* **Cash flows:** 1–12 signed payments; totals use full precision.
* **Two-account check:** an optional panel follows the payments and a lump sum forward at the annual rate,
  which is also charged on a balance below zero. With the net PV as the lump sum, the two balances are equal
  from the last payment on.
* **Self-checks:** four optional prompts, no score.

The full model, its adaptations from Friedman's description, and acceptance cases are in
[SPECIFICATION.md](SPECIFICATION.md). The recorded source brief is in [DESIGN.md](DESIGN.md).

### Running it locally

Open `index.html` in a browser. There's no build step, installation, or server, and
everything is local. Model tests run with Node: `node tests/model-tests.cjs`.

### License and Citation

The source code for this web application is licensed under the [MIT License](LICENSE). You
are free to use, modify, and distribute the software, consistent with the Living Paper's
request that code based on Friedman's proposals remain open source.

The economic concepts are David Friedman's. The West Texas A&M University name, seal, and
branding assets are not covered by the license and do not imply institutional endorsement
of derivative works. If you use or adapt this activity, please cite this repository.

---
*Economic concepts: [David Friedman](http://daviddfriedman.com/Living_Paper/living_paper.htm). Development: [Eric McKee](https://github.com/financeprofessormckee),
Paul and Virginia Engler College of Business, West Texas A&M University.*
