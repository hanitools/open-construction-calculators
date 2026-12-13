# Migration plan / Migrationsplan

The live project at https://www.hanitools.de/bedarfsrechner provides seven free public tools. Public pages were inspected on 2026-12-13. They use Next.js compiled assets; the standalone original source was supplied separately and reviewed on 2026-12-13. The seven calculators are published as a static build and their full editable source archive is included. The original application remains unchanged.

| Original calculator | URL | Key acceptance checks |
| --- | --- | --- |
| Flat-roof drainage slope | https://www.hanitools.de/gefaelleplan-rechner | slope, height distribution, plan, section, 3D, DXF, quantity range |
| Pitched roof | https://www.hanitools.de/steildach-rechner | geometry, openings, tiles, battens, ridge, verge, clamps from project input |
| Drywall | https://www.hanitools.de/trockenbau-rechner | wall systems, net and gross areas, openings, boards, profiles, reserves |
| External insulation | https://www.hanitools.de/wdvs-rechner | facade net area, project consumption, thermal estimates |
| Windows and doors | https://www.hanitools.de/fenster-rechner | multiple items, measurements, perimeter, installation quantities, CSV |
| Tile quantity | https://www.hanitools.de/fliesen-rechner | coverage, waste, packs, adhesives and grout |
| Tile layout | https://www.hanitools.de/fliesen-schnittplan | layout, offset, cuts, leftovers, print |

## Extraction checklist

1. Locate actual route files and resolve their imports in the original HaniTools checkout. Keep the original app unchanged.
2. Copy calculator-only components, pure functions, types, data and assets into a separate project. Separate account-linked save integration from public calculation functions. Do not copy billing, auth, backend, API secrets, private customer data or internal services.
3. Inspect dependencies and licensing. Keep proprietary standards documents, logos and manufacturer documents out of the repository unless redistribution is allowed. Link to sources and require user-provided factors where necessary.
4. Preserve behaviour, validation, visuals, exports and examples. Refactor shared modules only after establishing regression tests.
5. Compare outputs against the live public calculators using equivalent inputs, including default cases, openings, zero or invalid inputs, reserves, rounding, and geometry edge cases. Record actual outcomes and differences.
6. Add German/English UI, public demo, documented functions, print/export, accessibility and offline functionality as appropriate.
7. Run tests and secret scanning before publication. Document limitations and source attribution.
8. Maintain legitimate releases, issues, contributions and usage evidence. Submit the application only with accurate repository and maintainer details.

The original source tests passed locally. No funding has been awarded or claimed.

## Expansion

Six supplemental estimators have been added (plaster, insulation boards, simplified U-value, bulk aggregate, membrane rolls and floor covering). All 14 supplemental calculators now offer account-free local drafts, JSON projects, CSV and browser printing. The original seven retain their existing independent local features.

## Directory and additional estimators

The unified search directory links all 25 tools, including the seven advanced original calculators. Four additional supplemental estimators (sealant cartridges, wallpaper, decking boards, and straight-run fence panels) are included with explicit assumptions and regression tests. The 18 supplemental calculators retain local project storage and export functionality. Versioned static JavaScript copies prevent stale browser code; original library and demo source remain editable in `index.js` and `demo.js`.

## Supplier comparison

A dedicated browser-based offer comparison has been added to the directory. Compare up to 100 shared material rows for two suppliers with discounts, shipping, exact decimal rounding, missing-price handling, local project files and CSV exports. No account, server, vendor integration or commercial HaniTools code is used.

## Multilayer thermal comparison

The independent multilayer U-value comparison provides two editable variants, individual layer thickness and conductivity, surface resistance, shared thickness visualization and local project export. User-provided project coefficients remain explicit and the model is described as a preliminary estimate.
