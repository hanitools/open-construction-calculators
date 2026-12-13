# Changelog

## Unreleased

- Round material cost lines using exact decimal multiplication, including at half-cent boundaries.
- Add a local carport description-to-estimate workflow with narrow external AI intent schema, editable assumptions, deterministic quantities, manually supplied prices and review-gated estimate exports. No network AI provider or commercial backend.

- Add the Hani Plan Studio local project binder with links to 16 supported tools, explicit validated snapshots and portable JSON bundles; no writes to active tool drafts.

- Add schematic wood joint learning models with editable cross half-lap, mortise/tenon and simplified trapezoid profile, geometric material accounting and local exports.

- Add two-dimensional sheet cutting estimator with eight heuristic variants, guillotine cuts, kerf/trim/offcut reconciliation, material/thickness grouping, grain restrictions, cabinet handoff and exports.

- Add Hani Plan Studio cabinet planner with divided rectangular carcass, shelves, optional applied back/doors, grouped geometric panel and edge quantities, front/spatial views and panel exchange export.

- Add Hani Plan Studio wall assembly estimator with editable layers, timber share, material areas/volumes, simplified independent heat paths, timber-frame geometry handoff and individual-path thermal comparison.

- Extend independent startup recovery to all supplemental estimator entry pages and keep timber-cut session handoffs until the first successful rendering.

- Add Hani Plan Studio carport geometry using the shared roof model, pairs of posts, longitudinal beams, section-specific quantity lists, spatial/plan/section views, and local material/roof/cut exports.

- Add Hani Plan Studio roof geometry estimator with gable/mono-pitch roofs, overhangs, rafter and batten grids, area/volume estimates, three schematic views, local exports and net-quantity handoffs.

- Add Hani Plan Studio geometric timber-frame wall estimator with openings, 2D/oblique 3D drawings, cut list, area/volume results and local material/cut handoff.

- Add Hani Plan floor plan sketch with shared room model, rectangular room dragging, overlap detection, shared edge accounting, schematic isometric view, JSON/SVG export and area handoff.

- Add HOAI building fee orientation with the § 35 fee table, linear interpolation, nine selectable § 34 building phases, reference-rate choice, expenses and editable VAT, plus local budget-proposal handoff.

- Harden public startup: static crawlable directory, independent recovery notice and manual cache refresh, verified offline precache bytes, blank-navigation fallback and language-aware offline banner.
- Clarify outdoor area category in the area schedule and CSV.

- Add Hani Plan construction budget range with editable net rates, cent-accurate group allocations across low/base/high scenarios, separate extras, a preliminary fee-basis proposal and local BGF handoff.

- Correct living-area height allocation: uniformly clear heights below 1 m are excluded, 1 to below 2 m count half, and at least 2 m count in full. Separate explicit measured-subarea mode for varying ceiling heights; preserve legacy manually measured projects.

- Add Hani Plan stair geometry calculator with adjustable target rise and step length, manual riser count, available run check, dimensioned SVG section and bilingual local project exports.

- Add Hani Plan GRZ/GFZ calculator with user-defined limits, regular ancillary-coverage reference, rectangular SVG site sketch, bilingual UI and local project exports.

- Add Hani Plan living-area and simplified area schedule with a versioned room model, bilingual independent page, local draft, JSON and CSV, print and anonymized share links.

- Add WDVS board dimensions, piece and optional whole-pack estimates while retaining the original surface-based quantity.

- Original drywall calculator: add single-sided freestanding lining with one or two layers, use W111 as the default for new projects, preserve older project files, and add regression and acceptance fixtures.
- Correct a flat-roof label and permit centimetre-resolution roof dimensions.

- Clarify wallpaper roll-count changes, add rectangular format-to-units helpers for masonry and paving, and link directly to the multilayer editor.
- Localize input errors and numeric output, retain selected language across supplemental tools, and add public project attribution.
- Correct material list source names, singular wording, and timber plan legend.
- Add acceptance fixtures from independent calculator testing.

- Add skirting and straight gutter material estimates with bilingual descriptions and material list transfer.
- Correct stock rounding at numerical boundaries and ensure positive material quantities require at least one package.

## 0.2.4 — 2026-12-13

- Add contribution templates, website integration guidance and explicit offline update control.

- Add a mixed-length timber cutting plan with saw kerf, end trim, offcuts and material-list transfer.
- Normalize floating-point display artifacts in transferred estimated quantities.
- Add nine regression cases.

## 0.2.3 — 2026-12-13

- Add a shared local material list with order quantity transfer from supplemental calculators.
- Export JSON and safe CSV, print, and import into the supplier comparison without overwriting its saved draft.
- Add eight material-list regression tests.

## 0.2.2 — 2026-12-13

- Add an offline cache scoped to the public project, with versioned assets, local-only storage and web app manifest.
- Support cached original calculator query routes and separate comparison tools.
- Add nine offline routing and cache regression tests.

## 0.2.1 — 2026-12-13

- Dimensioned schematic SVG previews for concrete, excavation, decking, wallpaper and straight fence.
- Seven new geometry regression tests.
- Normalize zero percent display when comparing identical U-value variants.

## 0.2.0 — 2026-12-13

- 27 free account-independent calculators in a searchable directory.
- Seven original HaniTools calculators with advanced geometry, local project files and available CSV, SVG and DXF output.
- Eighteen supplemental estimators with formulas, local drafts, JSON, spreadsheet export and print/PDF in the browser.
- Dedicated multi-item supplier comparison with discounts, freight, missing-price handling and exact decimal rounding.
- Dedicated multilayer U-value comparison with two variants, editable homogeneous layers and common-scale thickness visualization.
- Full editable original calculator source available as individual files and a ZIP.
- Developer API type declarations, contribution and security guidance, deterministic static asset builds.

## 0.1.0 — 2026-12-13

- Eight initial supplemental calculators, dependency-free JavaScript API and German/English demo.
- MIT license and regression tests.
