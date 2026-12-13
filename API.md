# JavaScript API

No npm dependencies are required for the independent root modules. All functions return structured values and validate their inputs. All calculations are estimates; individual project factors must be checked.

```js
import { concrete, insulationBoards, wallpaper } from './index.js';
// Three metres cubed, plus a 10% reserve:
const result = concrete({ length: 5, width: 4, thickness: 0.15, reservePercent: 10 });
console.log(result.orderM3);
```

```js
import { compareSuppliers } from './supplier-costs.js';
const result = compareSuppliers({
  items: [{name: 'Material', unit: 'm²', quantity: '10.5', priceA: '2.45', priceB: '2.60'}],
  vendorA: {name: 'A', discount: '5', shipping: '0'},
  vendorB: {name: 'B', discount: '0', shipping: '2.50'}
});
console.log(result.cheaper, result.differenceCents);
```

```js
import { calculateAssembly } from './thermal-layers.js';
const result = calculateAssembly({
  name: 'Example', rsi: '0.13', rse: '0.04',
  layers: [{ name: 'Homogeneous layer', thicknessMm: '100', lambda: '0.04' }]
});
console.log(result.uValue); // W/(m²·K)
```

See the declarations in `index.d.ts`, `supplier-costs.d.ts`, `thermal-layers.d.ts` and the regression tests for parameter units, return fields and error behavior.

## Hani Plan room model

`hani-plan-model.js` exports `normalizePlan`, `calculateAreas`, `readPlan`, `anonymizePlan` and a public `PLAN_STORAGE_KEY`. The version-1 model uses metres and room coordinates from a rectangular planar origin. `kategorie` is independent of `wohnart`; outdoor areas are excluded from the simplified indoor area schedule. The input geometry is retained in JSON so other planning tools can reuse it. No official measurements, legal assessment or standards verification are provided.

`hani-plan-zoning.js` provides `normalizeZoning`, `calculateZoning`, `readZoning` and `anonymousZoning`. Actual ratios are compared with user-supplied limits; the schematic rectangular geometry is not a surveying or permitting tool.

`hani-plan-stair.js` provides `normalizeStair`, `calculateStair`, `readStair`, `anonymousStair`, riser/tread metrics and scaled stair-section points in metres. It models a single straight stair flight without landings, not compliance or construction.

`hani-plan-cost.js` exports `normalizeCost`, `calculateCost`, `readCost`, `anonymousCost`, and `bgfTransfer` / `readBgfTransfer`. Calculate net budget scenarios using caller-provided rates and return integer cents with reconciled cost-group allocations. The separate fee-basis proposal is not a verified HOAI cost calculation.

`hani-plan-hoai.js` exports `FEE_TABLE`, `BUILDING_PHASES`, `normalizeHoai`, `calculateHoai`, and a strictly bounded cost-proposal handoff. Integer cent outputs are based on statutory orienting values and selected building phases, not legal advice.

`hani-plan-sketch.js` exports `sketchGeometry`, `sketchDrawing`, `addSketchRoom`, `moveSketchRoom` and `sketchExample` using the same versioned room model. Unique/shared/outer edge lengths are geometric schematic edges, null when rooms overlap; they are not verified physical wall quantities.

`timber-frame.js` exports `normalizeFrame`, `calculateFrame`, `frameDrawing`, `readFrame` and `frameCutProposal`. Integral millimetres, geometric wall/void/member accounting and a section-specific cut proposal; no structural sizing or validation.

`studio-roof.js` exports `normalizeStudioRoof`, `calculateStudioRoof`, `roofDrawing`, `roofCutProposal` and `readStudioRoof`. Uniform rectangular roof geometry, theoretical member axes and continuous row lengths, in millimetres and SI areas/volumes; no structural assessment or finished cutting dimensions.

`studio-carport.js` exports `normalizeCarport`, `calculateCarport`, `carportRoof`, `carportDrawing`, `carportCutProposal` and `readCarport`. Geometry in millimetres with shared roof calculations, no structural or foundation design. Cut handoff is separated by member group and proposes rounded axis lengths only.

`studio-wall.js` exports `normalizeWall`, `calculateWall`, `wallPaths`, `frameWallProposal`, `wallThermalProposal`, `wallDrawing` and `readWall`. Independent area-weighted 1D heat paths, one framed layer, arithmetic net quantities; not ISO 6946 or moisture/fire/sound/compliance verification.

`studio-cabinet.js` exports `normalizeCabinet`, `calculateCabinet`, `cabinetPartLabel`, `cabinetPanelList`, `cabinetDrawing` and `readCabinet`. Exact integer mm panel dimensions with at most 1 mm remainder distribution; schematic boxes and net quantities, not joinery, hardware or structural verification. Panel exchange schema `hanitools-sheet-parts` v1 groups material and thickness.

`studio-sheet-cut.js` exports `normalizeSheetProject`, `sheetProjectFromParts`, `defaultSheetStocks`, `calculateSheetCuts`, `readSheetProject` and `sheetDrawing`. Integral tenth-mm guillotine rectangle packing, consistent area reconciliation, material/thickness isolation and grain-aware rotation. No global optimality or machine safety guarantee.

`studio-joinery.js` exports `normalizeJoinery`, `calculateJoinery`, `joineryFaces`, `joineryDrawing` and `readJoinery`. Integral mm dimensions, complementary illustrative profiles and exact geometric raw/removal/remaining volumes; not a fabrication, structural or assembly-path design.

`studio-projects.js` exports `STUDIO_TOOLS`, `emptyBinder`, `normalizeBinder`, `captureDraft`, `putBinderEntry`, `removeBinderEntry`, and `readBinder`. The versioned local binder validates each snapshot using the owning calculator reader and does not write to active drafts.

`studio-carport-workflow.js` exports `parseCarportText`, `normalizeIntent`, `applyCarportIntent`, `externalPrompt`, `estimateRows`, `calculateEstimate`, `normalizeWorkflow`, `readWorkflow`. Local rules and strict intent schema; prices are user-supplied, incomplete estimates have no total, per-line integer-cent calculations. No network/model calls.
