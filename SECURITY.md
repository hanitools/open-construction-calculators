# Security

This repository contains only public, account-free calculator source, documentation and static browser builds. It must never contain private HaniTools modules, customer projects, credentials, account or backend code.

## Reporting a potential vulnerability

Please contact support@hanitools.de with a short description, affected calculator, reproducible synthetic inputs and browser version. Avoid publicly posting exploit details or personal data. Reports are reviewed as resources allow; no guaranteed response time or reward is promised.

## Development safeguards

- Treat imported JSON as untrusted. Validate schema, row count, numbers and length; reject unexpected formats.
- Render user text as text content. Do not add raw HTML interpolation.
- Neutralize spreadsheet formula prefixes in user-controlled exported CSV cells.
- Keep calculations, drafts and exports local; do not add hidden network connections.
- Preserve the original calculator security constraints. See SICHERHEIT.md.
- Run automated tests after changes and verify the public calculator pages before release.

## Automated credential check

Run `python3 scripts/check-public-secrets.py` for the public working tree or add `--history` for reachable commits and tags. The same checks run on GitHub Actions, including ZIP members and generated browser assets. Results contain rule names and locations, never matched values. This is a preventive pattern-based check, not proof that every possible credential is absent. Do not store credentials, private configuration, customer data or commercial application code in this repository. If a credential is accidentally committed, revoke or rotate it immediately and report it privately.

Offline assets are checked against SHA-256 content hashes before a new service-worker cache is accepted. Corrupt or incomplete responses reject installation rather than replacing the previous verified cache. The startup recovery action is scoped to this project and preserves saved local project drafts.
