# Integration / Einbindung in andere Websites

The public project is independent from any commercial software, has no account requirement, and contains no backend logic.

## Link to the free tools

`https://hanitools.github.io/open-construction-calculators/` opens the searchable calculator directory. The existing seven original tools are available at `original.html`; individual query routes are linked directly in the directory. Standalone tools have their own pages.

## Embed on a website

For an existing website, the simplest method is a link to the public calculators. Self-hosting the static files is also possible. Use a dedicated public path with a trailing slash, for example `/rechner/`. Keep every current HTML, referenced JS/CSS chunk, manifest and service worker in the same directory, preserving the relative file names. Use the generated `service-worker.js` asset list for the current browser release; do not deploy repository development files or source archives unless intended. HTTPS is required for service worker support except for localhost.

The root entry uses relative links. For the original calculator UI, the static project-path build uses `original.html?rechner=...` routes. See the original-source README for a standalone root-route build.

Host projects under an isolated path and do not expose private application routes or database access. The service worker is scoped only to its own project directory and does not intercept unrelated paths. On another origin existing browser-local drafts will be separate; use JSON project export/import to move data between origins.

## Reuse calculation functions instead of duplicating them

The independent JavaScript libraries are documented in [API.md](API.md). Use the same validated pure functions to implement a custom UI. Do not copy the generated versioned browser files as editable source.

## Account integration

Optional integrations may allow users to transfer their own results into another authenticated application. Keep local save, file export, calculation and printing available without an account. Do not include integration credentials, private business logic, customer records or access controls in the public repository.
