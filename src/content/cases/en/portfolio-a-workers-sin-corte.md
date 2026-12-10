---
title: Moving the website to the edge without a single error
description: From a container on a VM to Cloudflare Workers Static Assets in one day and four phases, with a curl loop watching the cutover. Zero errors.
date: 2026-12-09
draft: false
kind: Platform
order: 10
stack: [Cloudflare Workers, Static Assets, Astro, GitHub Actions, Wrangler]
result: Zero errors during the domain cutover, atomic deploys from CI and rollback with one command. The 530 on every deploy is gone.
---

## Context

This website was served by nginx on a free Oracle Cloud VM, through a Cloudflare Tunnel. Three
problems:

- Every deploy recreated the container and caused **a few seconds of 530**.
- Publishing took two steps in two repos: bump the image tag and deploy with Ansible.
- Serving static files depended on a VM, Docker and a tunnel.

## Design

- **Workers Static Assets**, not Pages: it allows a custom Worker on a single route.
- **A minimal Worker** answers only `/served-by.json` with the edge colo serving the page. The
  footer still says who serves it. Everything else is assets, free and outside the daily quota.
- `workers_dev: false` and no preview URLs: no other public URL of the site should exist.
- Deploys from CI on merge, with the already-sanitised `dist/` as an artifact and actions pinned
  by SHA.
- A least-privilege Cloudflare token (Workers scripts and routes), stored in the secrets manager
  and handed to GitHub without ever being printed.

## The four phases

1. Branch and PR with the Worker, the security headers and the CI.
2. Deploy to a test hostname and verify through the edge: routes, 404, headers, sitemap, search
   engine verification.
3. **Apex cutover** with a `curl` loop every 2 seconds. Instead of waiting the ~3 minutes of CI, I
   deleted the CNAME and attached the domain to the Worker **via API in the same second**. The
   route was merged into git afterwards and the deploy left everything as it was.
4. Cleanup: the container leaves the VM, which now only runs external monitoring.

## Surprises

- `upload-artifact` **excludes hidden files** by default: without `include-hidden-files`,
  `.well-known/` was lost.
- In `_headers`, a header matched by two rules is **joined with a comma**: the generic
  `Cache-Control` had to be removed before setting the specific one.
- `www` could not be a redirect rule (the token lacked that permission): it is a second,
  four-line Worker that returns a 301 keeping path and query.

## Result

- Zero errors in the apex cutover and in the `www` one.
- Assets served from the edge (`cf-cache-status: HIT`), atomic deploys, rollback with
  `wrangler rollback`.
- A pending audit item (a serve-stale cache to hide the 530) was closed without doing it: the
  problem no longer exists.

## What I learned

- Sometimes the best fix for a symptom is removing the architecture that produces it.
- An error-free DNS cutover is planned: verify first on another name, do the critical step by API
  and keep a loop watching.
