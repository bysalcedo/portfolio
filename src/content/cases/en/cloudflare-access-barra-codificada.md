---
title: The encoded slash that bypassed Cloudflare Access
description: An outside-in audit found the IdP admin console reachable with a %2F. Closed in two independent layers the same day.
date: 2026-12-10
draft: false
kind: Security
order: 7
stack: [Cloudflare WAF, Cloudflare Access, Traefik, Authentik, Loki]
result: Access bypass closed at the edge and at the origin, verified with the first layer switched off.
---

## Context

The identity provider (Authentik) is the only thing at home published to the internet: Cloudflare
Access and the WARP login need it. Its admin console, `/if/admin/`, was additionally protected by
an Access application. In the December audit I tested that protection from outside, the way an
attacker would, with `curl --path-as-is` against the edge.

## The finding

- `/if/admin/` returned a 302 to Access, as it should.
- `/if/admin%2F`, `/if%2Fadmin/` and `/if/admin%2Fcore` returned **200 with the admin console**.

Access matched the path without decoding it; the origin decoded it and served the console. The
admin API still required a session (403), so the flaw was in the Access layer, not in Authentik.
But a defence layer that one character gets past is not a layer.

## The fix, in two layers

**Layer 1, at the edge (minutes).** A custom WAF rule that blocks, on that host, any path whose
*undecoded* form contains `%2f`, `%5c` or `%25` (double encoding), lowercased. None of those
forms has a legitimate use on an IdP.

**Layer 2, at the origin (hours).** The tunnel published the whole of Authentik. I replaced that
with an allowlist:

- The generic `Ingress` now listens only on the internal entrypoint.
- An `IngressRoute` on the tunnel entrypoint admits only the prefixes a login from outside needs:
  flows, executor, static assets, health, OIDC and one exact branding path.
- An explicit `allowEncodedSlash: false` on that entrypoint. Traefik's documentation and its
  security advisory disagreed on the default; I checked it on the deployed version and it was
  `true`.

The prefixes did not come from the documentation but from **7 days of Loki logs** filtered by
external IP. A non-obvious detail: home traffic reaches Traefik SNATed to a pod IP, so only the
tunnel entrypoint records the real client IP.

## Verification

- With the WAF rule on: all five variants return 403; the normal login stays at 200.
- **With the rule off for 10 seconds**: the same paths return 400 or 404 from Traefik. The second
  layer works on its own.
- The user interface and the admin API return 404 from outside; nothing changes from the LAN.
- The external uptime probe, which requests the root and follows redirects, stays green.

## What I learned

- Audit tests have to run from where the attacker is, not from the LAN.
- A WAF rule is a patch; reducing surface at the origin is the fix. Having both, and testing each
  one separately, is what turns "I think it is closed" into "it is closed".
- Every change had its prior-state backup and its rollback recipe before it was applied.
