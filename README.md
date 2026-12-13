# HaniTools Open Construction Calculators

A dependency-free, manufacturer-independent starting point for a free construction material calculator library. Designed to run locally in a browser or as JavaScript functions in other projects.

**Status:** 43 free calculators. The thirty-six supplemental estimators (including the supplier, multilayer and timber-cut tools) and the seven original HaniTools calculator applications are available independently of the commercial software.

- [Open the calculator directory](https://hanitools.github.io/open-construction-calculators/)
- [Open the seven original calculators](https://hanitools.github.io/open-construction-calculators/original.html)
- [Complete editable source of the seven original calculators (ZIP)](HaniTools-Bedarfsrechner-Quellcode.zip)
- [Security review](SICHERHEIT.md), [manufacturer references](HERSTELLERDATEN.md), [dependencies](ABHAENGIGKEITEN.md), [browser licenses](BROWSER-LIZENZEN.md)

The original calculators use React/Vite. Their editable source is in [original-source/](original-source/) with all files, tests, license and build instructions. A matching ZIP is also available. The compiled browser files are included for GitHub Pages. The twenty single-form supplemental estimators are in the root JavaScript library, and the advanced supplier, multilayer and timber-cut tools have their own modules. No commercial HaniTools modules, accounts, database or backend are included.

## Included

| Calculator | Function |
| --- | --- |
| Concrete volume | concrete |
| Screed material | screed |
| Masonry block quantity | masonry |
| Paving stones and compacted layer | paving |
| Paint quantities | paint |
| Equal-length timber stock planning | timber |
| Excavation volume | excavation |
| Material cost totals | materialCosts |
| Plaster | plaster |
| Insulation boards | insulationBoards |
| Simplified U-value | thermalResistance |
| Bulk aggregate | bulkAggregate |
| Membrane roll quantity | membraneRolls |
| Floor covering | floorCovering |
| Joint sealant | jointSealant |
| Wallpaper | wallpaper |
| Decking boards | decking |
| Straight fence panels | fence |
| Skirting boards | skirting |
| Straight gutter quantities | gutter |
| Multi-position supplier comparison | compareSuppliers (supplier-costs.js) |
| Multilayer U-value comparison | compareAssemblies (thermal-layers.js) |
| Timber cutting plan | planTimberCuts (timber-cut.js) |

## Hani Plan – architecture and planning

[Open the Carport estimate workflow](https://hanitools.github.io/open-construction-calculators/hani-plan-carport-assistent.html). Local rule-based extraction of explicit dimensions, optional external AI intent JSON checked against a narrow schema, editable geometry, own net rates and labor, and review-gated estimate print/CSV. No integrated AI provider, photo recognition, live prices, structural verification or commercial software connection. This is a workflow, not an extra calculator.

[Open the Hani Plan Studio project binder](https://hanitools.github.io/open-construction-calculators/hani-plan-studio.html). Local-only overview and opt-in snapshots of 17 supported drafts. A versioned project bundle validates and exports individual copies; it never overwrites active calculator drafts and does not require an account. This is a utility, not an additional calculator.

[Open the living area and area schedule](https://hanitools.github.io/open-construction-calculators/hani-plan-flaechen.html). An independent room model with editable WoFlV eligibility, height deductions, outdoor factors, and a simplified area schedule distinguishing NUF, TF, VF, NRF and a construction-allowance-based BGF estimate. Local JSON/CSV, print, and anonymous share links. No official area or standards certificate. Room model is designed for a future sketch editor.

[Open GRZ/GFZ and the schematic site plan](https://hanitools.github.io/open-construction-calculators/hani-plan-grz.html). Compare supplied limits for main and ancillary coverage and floor area; optionally use input rectangle dimensions or an explicit development-plan limit. SVG sketch, local JSON/CSV, print and anonymous links. Preliminary arithmetic, not a legal planning assessment.

[Open the straight stair geometry calculator](https://hanitools.github.io/open-construction-calculators/hani-plan-treppe.html). Estimate risers, treads, run and inclination with a dimensioned SVG section, editable step length and optional available space. Practical geometry notices, not a DIN 18065 compliance or construction assessment.

[Open the construction budget range](https://hanitools.github.io/open-construction-calculators/hani-plan-kosten.html). Editable net example rates, scenario bounds, exact cent allocation across cost groups 200–700, separate land and financing inputs and a project-specific, unverified fee-basis proposal. Optional estimated gross floor area handoff from the area calculator. No market-rate claim, formal DIN 276 cost determination or HOAI verification.

[Open HOAI fee orientation for buildings](https://hanitools.github.io/open-construction-calculators/hani-plan-hoai.html). Official § 35 fee table, linear interpolation, selected § 34 building phases, a user-selected reference rate, expenses and editable VAT. Local cost-proposal handoff, not a legal fee determination.

[Open the floor plan sketch](https://hanitools.github.io/open-construction-calculators/hani-plan-grundriss.html). Rectangular rooms, drag or exact position input, overlap detection, unique and shared geometric edges, 2D/isometric SVG, JSON and browser print/PDF; compatible with the public room model and area calculator. This is a schematic, not a CAD or measured wall plan.

[Open Hani Plan Studio – timber framing](https://hanitools.github.io/open-construction-calculators/hani-plan-holzrahmen.html). Geometric single-wall quantities with rectangular openings, editable nominal grid and uniform cross-section, 2D/oblique 3D SVG, net timber length and volume, local project/CSV/PDF and optional cut or material-list handoff. It does not design or verify structural members, connections or safety.

[Open Hani Plan Studio – roof planner](https://hanitools.github.io/open-construction-calculators/hani-plan-dachstudio.html). Symmetric gable and mono-pitch geometry, horizontal overhangs, equalized rafter and batten grids, net roof area, theoretical member lengths and volume, plan/section/spatial views, local exports and material/cut handoff. Rafter axis lengths are not final shop-cut dimensions; no structural assessment, support or connection design.

[Open Hani Plan Studio – carport planner](https://hanitools.github.io/open-construction-calculators/hani-plan-carport.html). Open rectangular carport model using the shared roof geometry, equalized post axes, two longitudinal beam axes, geometric post heights, separated timber sections and net quantities. Spatial/plan/section views, optional roof cover, local exports, compatible roof project JSON, material list and single-section cut handoffs. No structural or foundation design.

[Open Hani Plan Studio – wall assembly](https://hanitools.github.io/open-construction-calculators/hani-plan-wandaufbau.html). Editable homogeneous layers and one timber/insulation layer, net quantities and area-weighted independent heat paths. Timber-frame geometry handoff and individual-path U-value comparison. This is an illustrative arithmetic estimate, not an ISO 6946 assessment or building physics/compliance verification.

[Open Hani Plan Studio – cabinet planner](https://hanitools.github.io/open-construction-calculators/hani-plan-schrank.html). Rectangular carcass with bays, shelves, applied back and overlay doors, geometric panels, net material and edge lengths, grouped parts exchange JSON and spatial/front SVG. No hardware, joinery deductions, strength or stability check; not a ready-to-fabricate drawing.

[Open Hani Plan Studio – sheet cutting](https://hanitools.github.io/open-construction-calculators/hani-plan-plattenzuschnitt.html). Deterministic guillotine packing heuristic with separate material/thickness stock groups, optional 90° rotation, kerf and trim accounting, graphical sheet placements, JSON/CSV/SVG exports, cabinet parts handoff and purchase sheet counts. Not a global optimum or machine-ready cutting program.

[Open Hani Plan Studio – wood joints](https://hanitools.github.io/open-construction-calculators/hani-plan-holzverbindungen.html). Illustrative cross half-lap, rectangular mortise/tenon and simplified dovetail profile, editable geometry, spatial/exploded/profile drawings and exact raw/removal/remaining volume accounting. Not verified joinery, machining, load-bearing or assembly-path design.

## Shared material list

[Open material list](https://hanitools.github.io/open-construction-calculators/materialliste.html). Collect estimated order quantities from the supplemental calculators, edit additional material items locally and transfer the list directly into supplier comparison. Quantity rounding for price comparison is explicit. This is a public calculator utility, not the commercial order or customer management system.

## Supplier comparison

[Open supplier comparison](https://hanitools.github.io/open-construction-calculators/kostenvergleich.html). Compare up to 100 common material positions in two supplier offers, including discounts and freight. Decimal arithmetic is exact to the defined input precision, and line totals round to cents. Missing prices are never interpreted as free items. Local drafts, import/export, spreadsheet-safe CSV and print are included.

## Multilayer U-value comparison

[Open multilayer comparison](https://hanitools.github.io/open-construction-calculators/schichten-uwert.html). Compare two assemblies with up to 20 homogeneous layers each. Set individual thicknesses, conductivity and surface resistances. Results show the layer and total resistances, U-values, relative difference and thickness visualization at a common scale. Local project drafts, JSON, CSV and print are included. It is a simplified series-resistance model, not a compliance, moisture or thermal-bridge verification.

## Timber cutting plan

[Open timber cutting plan](https://hanitools.github.io/open-construction-calculators/holz-zuschnitt.html). Plan up to 200 mixed pieces on stock lengths with tenths-of-a-millimetre arithmetic, saw kerf and end trimming. The first-fit decreasing heuristic produces cut sequences, stock count, offcuts and utilization; it is not guaranteed globally optimal. Transfer stock quantities to the shared material list, export local projects and CSV, or print. No structural or occupational safety design.

## Free and account-free

All 43 calculators can be used without an account. The supplemental calculators support local draft storage, JSON project export/import and browser print/PDF; calculation tools provide CSV results and the floor plan sketch provides SVG exports. The directory groups all 43 calculators by trade and supports search in German and English. Each supplemental calculator explains the calculation formula. Concrete, excavation, decking, wallpaper and fence include dimensioned schematic previews with SVG export. Data processing runs in the browser. After one successful online load, the static project files are cached for offline use. A status message indicates when the cache is ready. Installation as a web app depends on the browser and operating system. The original calculators provide their own project files, local drafts and available CAD/CSV exports.

## Developer resources

- [Contributing](CONTRIBUTING.md)
- [Website integration](INTEGRATION.md)
- [Security](SECURITY.md)
- [JavaScript API and TypeScript declarations](API.md)
- [Calculation formulas](BERECHNUNGSFORMELN.md)
- [Changelog](CHANGELOG.md)

## Start / development

Node.js 20 or newer. No npm dependencies for the supplemental calculators. The original calculators use the separate React/Vite source archive.

```sh
npm test
npm run build:public
python3 -m http.server 8000
```

Open http://localhost:8000 for the browser demo.

```js
import { concrete } from './index.js';
console.log(concrete({ length: 5, width: 4, thickness: 0.15, reservePercent: 10 }));
// { netM3: 3, orderM3: 3.3000000000000003 }
```

All material-specific coverage, yield or consumption factors must come from verified project specifications. Length in metres unless a field explicitly specifies millimetres. Reserves and roll/package rounding are applied separately. Cost input uses a consistent currency and tax basis chosen by the caller.

## Limitations

The calculations are quantity estimates only. No structural, fire protection, thermal, drainage, excavation safety or building compliance certification. Timber planning assumes equal lengths, no saw kerf, and no defects; confirm actual cut allowance and stock sizes. Excavation is a rectangular volume estimate without slopes, access, shoring or soil safety design. The cost function is a simple estimate, not an accounting or tax engine.

The U-value tool is a simplified one-dimensional estimate with user-provided layer and surface resistances; it is not an energy, thermal bridge or moisture verification. Membrane quantities use an area coverage approximation and no detailed seam or layout plan. Loose aggregate conversion depends on actual material and compaction. These assumptions are shown in the calculator.

The sealant estimate assumes a rectangular joint section. Wallpaper assumes a straight repeat and does not subtract openings. Decking assumes boards span a rectangular deck in one direction without end joints. The fence estimator assumes a straight run with an optional gate at its end; it does not determine structural resistance or foundations.

## Existing HaniTools calculators

See [migration notes](migration.md) for the seven original calculators. The source archive includes 15 test cases. Run `npm test` in `original-source/` or the extracted original calculator project to check them. Commercial HaniTools account, customer and billing data are deliberately outside the project scope.

## License

MIT for original project source added here. Third-party code and manufacturer documentation retain their own respective rights.
