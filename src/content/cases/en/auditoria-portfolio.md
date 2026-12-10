---
title: Auditing my own website as if it were someone else's
description: Black box against the edge and white box on the repo. The site was fine; the weak spots were around it. Seventeen findings, nearly all closed the same day.
date: 2026-12-08
draft: false
kind: Security
order: 13
stack: [Astro, GitHub Rulesets, Secret Scanning, Dependabot, nginx, Cloudflare]
result: Repo with a ruleset, secret scanning and push protection; npm audit at zero; sanitising applied to what is actually published.
---

## Context

This website is the first thing anyone evaluating my work sees. If I say I audit systems, it has
to survive an audit. I used two methods:

- **Black box** against the edge: `curl --resolve`, DoH, `openssl s_client`, unusual HTTP
  methods, paths that should not exist.
- **White box** on the repo: nginx, JavaScript, CI, dependencies and GitHub settings.

## What was fine

A CSP without `unsafe-inline` for scripts, `frame-ancestors 'none'`, TLS 1.3 only, an
unprivileged read-only container, CI actions pinned by SHA, JavaScript writing with `textContent`
and no internal IP or hostname in the build.

## What was not

The risk was not in the site but **around** it:

| Finding | Risk |
|---|---|
| `main` unprotected | A direct push or a stolen token publishes without going through sanitising |
| Secret scanning and push protection off | Free on a public repo, and disabled |
| A `renovate.json` nobody processed | Outdated dependencies with moderate advisories |
| Origin HSTS with `includeSubDomains` | Contradicted the zone's decision; latent |
| Sanitising skipped components and `public/` | Internal data could slip in outside `src/content` |

## Fixes

- **Ruleset** on `main`: PR required, build check required, no force push or deletion.
- **Secret scanning, push protection and Dependabot alerts** enabled via API.
- **Dependabot instead of Renovate** for this repo: getting the homelab's Renovate to process it
  meant changing its global configuration. Astro updated, `npm audit` at zero.
- **Sanitising runs over `dist/` after the build**: what matters is what gets published, not
  what is in a given folder.
- `security.txt` with an expiry, HSTS aligned with the zone and an image smoke test in CI.

## What I learned

- On a static site the real attack surface is the supply chain: who can publish and what happens
  before publishing.
- A configuration file nobody reads gives false security. Better the native tool that actually
  works.
