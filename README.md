# HaniTools Open Construction Calculators

A dependency-free, manufacturer-independent starting point for a free construction material calculator library. Designed to run locally in a browser or as JavaScript functions in other projects.

**Status:** 15 free calculators. The eight supplemental estimators and the seven original HaniTools calculator applications are available independently of the commercial software.

- [Open the eight supplemental calculators](https://hanitools.github.io/open-construction-calculators/)
- [Open the seven original calculators](https://hanitools.github.io/open-construction-calculators/original.html)
- [Complete editable source of the seven original calculators (ZIP)](HaniTools-Bedarfsrechner-Quellcode.zip)
- [Security review](SICHERHEIT.md), [manufacturer references](HERSTELLERDATEN.md), [dependencies](ABHAENGIGKEITEN.md), [browser licenses](BROWSER-LIZENZEN.md)

The original calculators use React/Vite. Their editable source is distributed as a ZIP with all source paths, tests, license and build instructions preserved. The compiled browser files are included for GitHub Pages. The new eight estimators are in the root JavaScript library. No commercial HaniTools modules, accounts, database or backend are included.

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

## Start / development

Node.js 20 or newer. No npm dependencies.

```sh
npm test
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

## Existing HaniTools calculators

See [migration notes](migration.md) for the seven original calculators. The source archive includes 15 test cases. Run `npm test` in the extracted original calculator project to check them. Commercial HaniTools account, customer and billing data are deliberately outside the project scope.

## License

MIT for original project source added here. Third-party code and manufacturer documentation retain their own respective rights.
