# Calculation formulas / Berechnungsformeln

The following estimates use project-specific inputs. Default values are examples, not manufacturer prescriptions. Round orders only after accounting for reserve, except where a calculation explicitly counts full pieces before applying reserve.

| Tool | Model | Important assumptions |
|---|---|---|
| Concrete | length × width × thickness | rectangular volume, reserve entered separately |
| Screed | area × thickness in cm × consumption per m² per cm | project bag size |
| Masonry | (wall area − openings) × blocks per m² | user provides actual effective block consumption |
| Paving | area × stones per m², layer volume = area × depth | density and delivery factors separate |
| Paint | net area × coats ÷ coverage | whole containers |
| Timber | floor(stock length ÷ piece length), then ceil(required pieces ÷ pieces per stock) | identical pieces; no saw kerf/defects |
| Excavation | length × width × depth; loose volume includes bulking | rectangular only; no safety planning |
| Costs | quantity × unit price, rounded in cents per line | no tax/accounting logic |
| Plaster | net area × thickness in mm × consumption per m² per mm | project layer consumption |
| Insulation boards | net area incl. reserve ÷ effective board area | whole boards and pack rounding |
| U-value | 1 / (Rsi + thickness in m / lambda + other layer resistances + Rse) | homogeneous layers, not proof of standards or compliance |
| Bulk aggregate | compacted area × thickness × loose factor × loose bulk density | actual material density and compaction must be verified |
| Membrane rolls | area incl. reserve ÷ ((length − end lap) × (width − side lap)) | approximate coverage, no seam layout or upstand calculation |
| Floor covering | net area incl. reserve ÷ effective pack area | full packs |
| Joint sealant | joint length (m) × width (mm) × depth (mm) = ml | rectangular section; no joint design |
| Wallpaper | ceil(wall length ÷ roll width), cut length rounded up to repeat, floor(roll length ÷ cut length) | continuous wall run, equal-height drops and straight repeat |
| Decking | ceil((deck width + gap) ÷ (board width + gap)) | continuous equal-length boards; n−1 internal gaps |
| Fence | ceil((fence length − end gate width) ÷ maximum panel width); posts = panels + 1 (+1 for end gate) | straight run, gate at end; no load or foundation calculation |
| Skirting | ceil((wall length − deductions) × reserve factor ÷ stock length) | aggregate length estimate, cuts and corners separate |
| Gutter | ceil(run length × reserve factor ÷ stock length); connectors = ceil(run length ÷ stock length) − 1; brackets = ceil(run length ÷ input max spacing) + 1 | one straight run, no laps, hydraulic sizing or system-specific fixing design |

See the original source archive for project-specific details and tests for the seven original calculators.

## Supplier comparison

For each supplier, sum rounded line amounts (quantity × unit price). Discount the goods subtotal, rounded to cents, then add shipping. Supplier totals are only compared when both prices are present for every item. Quantities support up to three decimal places and unit prices up to four. This is an estimate on a common net or gross price basis, not a tax or accounting engine.

## Multilayer U-value comparison

For each homogeneous layer R = thickness in metres / lambda. Add layer resistances and user-entered Rsi/Rse, then U = 1 / total resistance. Both variants are computed independently; the displayed change in B is relative to A. The layer bars use one shared thickness scale. The model excludes thermal bridges, air cavities, moisture and compliance verification.
