# Security policy

LinkEye follows links that strangers paste, so its safety rules matter. They are written down in
[`docs/THREAT-MODEL.md`](docs/THREAT-MODEL.md).

## Reporting a vulnerability

Email **ramivinit@gmail.com** with what you found, how to reproduce it and what an attacker could do with it.
Please don't open a public issue for a vulnerability, and don't test against other people's systems.

You'll get a reply within 7 days. Fixes for confirmed issues ship as soon as they are ready, with credit if
you'd like it.

## In scope

- Server-side request forgery through `POST /api/inspect`, including redirects and DNS tricks
- Using LinkEye as an open proxy or to amplify traffic
- Anything that stores, logs or leaks what a visitor pasted
- Script or markup injection into the page through a checked link

## Out of scope

- A verdict you disagree with. Please open an issue with the link's pattern (not a live scam link).
- Rate limits being per function instance (a known, documented limit).
