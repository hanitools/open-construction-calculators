# Contributing / Mitwirken

HaniTools Open Construction Calculators is a free collection of construction estimators. Bug reports, new calculation tests, accessibility fixes, documentation and small feature contributions are welcome.

## Development

- Root: plain JavaScript calculators, supplier comparison and simplified multilayer U-value tool.
- `original-source/`: the seven original browser calculators, React/Vite, with their full source and tests.
- The commercial HaniTools application is separate. Contributions must contain only code and data intended for this public project.

Use a supported Node.js version (22.12 or later recommended, CI uses 24).

```sh
npm test
npm run build:public
npm run check:assets
python3 -m http.server 8000
cd original-source
npm ci --ignore-scripts
npm test
npm run build
npm run build:pages
```

The root server hosts `index.html`, `original.html`, `kostenvergleich.html` and `schichten-uwert.html`. Open a draft in a separate browser profile before testing personal project data. Browser build outputs are versioned to avoid stale CDN assets.

## Calculation quality

1. State the formula, units, input ranges, rounding rules and limits of applicability.
2. Include at least a representative example and edge-case tests.
3. Never claim a quantity estimate replaces structural, thermal, moisture, drainage, fire protection or other professional verification.
4. Keep manufacturer-specific data traceable to public sources. Avoid copied catalogs, proprietary standards, protected images, logos, and data sets without redistribution permission.
5. Keep local storage and exports account-free. No analytics, external requests or private account integrations are needed for calculation.

Use a focused issue or pull request with steps to reproduce, expected output, actual output and synthetic inputs. Never attach a real customer's project or credentials.

## License

Original project contributions are provided under the MIT license. Third-party components and manufacturer references retain their respective rights. See LICENSE and HERSTELLERDATEN.md.
