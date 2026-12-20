---
title: "Zero Trust at home: closing my homelab to the internet"
description: "From publishing services behind SSO to publishing almost nothing: Cloudflare One, WARP, hostname routes and identity and device policies, at zero cost."
date: 2026-12-10
draft: false
format: articulo
stack: [Cloudflare One, WARP, Gateway, Cloudflare Tunnel, Terraform, Authentik, Traefik, Kubernetes]
---

## The question that changed everything

For months my homelab followed the model almost everyone uses: a Cloudflare Tunnel with no ports
open on the router, a reverse proxy inside the cluster and SSO (Authentik) in front of every
application. Photos, cloud storage, home automation and office suite, reachable from any browser
after a login.

It looked secure. Until I asked myself an uncomfortable question: **what has to fail for a
stranger to reach my data?** The answer was *a single thing*: a pre-login bug in the application,
an SSO bypass or a misconfiguration in the proxy. All of it exposed to the entire internet, 24
hours a day.

SSO protects the login. It does not protect the surface in front of the login. And that surface
was dozens of services.

## What Zero Trust is, without the marketing

Zero Trust Network Access (ZTNA) reverses the order. Instead of "I publish the service and ask for
a login", it is "**nobody sees the service until they prove who they are and which device they
are on**". Three conditions, all mandatory and in this order:

1. **Identity**: the user authenticates against the IdP.
2. **Device**: the machine is enrolled and meets a policy (an up-to-date operating system).
3. **Authorisation**: a policy says which specific hosts that user can reach.

If any of them fails, the service does not exist for that client: the name does not even
resolve. An internet scanner finds nothing, because there is nothing to find.

The difference from a classic VPN matters too. A VPN puts the device *on the network*: once
inside, it reaches everything. ZTNA grants access *to specific applications*, by hostname, and
being on the network grants no privilege at all.

![An enrolled device goes through identity, device, authorisation and Traefik with SSO to reach one application; for anyone else the private name does not resolve](../img/en/ztna-cerrar-casa-a-internet.png)

## The architecture

All on Cloudflare One's free plan. Cost: 0 euros.

```text
phone / laptop (Cloudflare One client, Authentik login)
  -> DNS to Gateway: the private hostname resolves to an IP in Cloudflare's range
  -> Gateway: policy by identity + port + device posture
  -> tunnel (private hostname route) -> cloudflared inside the cluster
  -> Traefik -> CrowdSec + Authentik SSO -> application
```

The key pieces:

- **Private hostname routes.** The tunnel announces names, never IP ranges. An enrolled device
  reaches `photos` or `cloud`, not "the home network".
- **Gateway as the decision point.** Every session is evaluated against identity, destination and
  device posture.
- **SSO still sits behind it.** ZTNA does not replace Authentik: it puts it *behind* another
  layer. Reaching an application requires getting through both.
- **A hard limit in Kubernetes.** The `cloudflared` NetworkPolicy only lets it talk to Traefik. A
  badly written route or policy in Cloudflare grants access to nothing else on the LAN.

## What I decided to keep public

This was the important part, and the hardest. ZTNA is not a product you install: it is a
**scoping decision**. Since 4 December, only two things at home face the internet:

- **The IdP**, because it authenticates the Zero Trust access itself. If it were private, nobody
  could log in to reach it. It is a chicken-and-egg problem, solved by hardening it (see below).
- **A read-only endpoint** that feeds the live card on this website.

Everything else went private in a single change, with a script that backs up the previous state
and reverts with one argument.

What broke, and I accepted in writing:

- **Public share links** for photos and cloud storage no longer open from outside.
- **Another person at home** needs the Cloudflare One client on their phone, and their policy only
  grants access to the five apps they use, filtered by SNI.
- **The home automation app on the phone** needs the client connected when away, or location
  stops updating.

Each of those costs is a feature that used to be available to anyone with the link. That is
exactly the surface I wanted to remove.

## Identity and device

**Identity.** Enrolment uses Authentik as the IdP, with an email OTP as a fallback if Authentik is
down (email does not depend on home). Gateway requires re-authentication every 7 days.

**Device.** A minimum operating system version rule per platform: Android, iOS and the kernel on
Linux. The criterion is not "the oldest still supported" but **the current major version of the
enrolled devices**. A phone that is not updated loses access from outside until it is; at home it
is not affected.

I deliberately left out checks that added nothing: disk encryption, firewall and application
checks do not exist on mobile, and some not on Linux either. A check that cannot be met on every
platform ends up disabled, and a disabled check gives false security.

## At home, direct; away, through the tunnel

One detail that makes the system actually usable: **at home nothing should go through
Cloudflare**. Going out to the internet to come back to the living room adds latency and
dependency.

The client detects whether it is on the home network with a *managed network*: it opens TLS
without SNI against the internal proxy and compares the SHA-256 fingerprint of its default
certificate with one pinned in the configuration. If it matches, it applies the `home` profile
(traffic straight over the LAN, DNS from the local resolver). If not, the away profile.

The design fails safe: if the fingerprint changes, the device thinks it is away and keeps working
through the tunnel. Slower, but never without access.

## What was not in the documentation

**Gateway evaluates policies against the real IP, not the initial one.** The client connects to
an IP in Cloudflare's range, but Gateway rewrites it to the IP the tunnel resolves at the origin
*before* evaluating network policies. My allow policy only matched the initial range and
everything fell into the default block. Symptom: `ERR_CONNECTION_CLOSED`, not a single line in
the `cloudflared` logs and 42 blocks in Gateway's GraphQL API. The free plan dashboard keeps very
little; GraphQL was what explained it.

**Android does not support "tunnel only" mode.** With the home profile, the app would not start.
Android has its own profile: full mode, with the home domain sent to the local resolver.

**The Terraform plan never converged.** The API returns the session duration as `168h0m0s`; I
declared it as `168h`. Same value, endless diff. A plan that is never clean hides the real drift.

**Posture is evaluated when the session opens** and cached for 5 minutes: a rule change can take
up to a quarter of an hour to show, and an open session is not cut.

**CrowdSec sees the tunnel pod's IP** for all WARP traffic. If that IP were banned, every user
would be cut off at once. It is allowlisted, with the reason documented.

## Hardening the only thing left outside

With almost everything private, the IdP became *the* attack surface. If it goes down, nobody gets
in from outside. A week later I audited it from outside, the way an attacker would, and found
work to do:

- **The admin console bypassed Cloudflare Access** with an encoded slash (`%2F`). Closed in the
  WAF and, independently, in Traefik.
- **The whole of Authentik was published through the tunnel.** Now only an allowlist of paths,
  taken from seven days of real logs: the ones a login from outside needs and nothing more.
- **The API schema**, 3.7 MB and 2.5 s of CPU per unauthenticated request, blocked.
- **A rate limit on the login endpoint**, calibrated with the real observed peak.

ZTNA does not end at the cutover. It shrinks the surface to something small enough to finally be
audited in full, and then you have to do it.

## And if everything goes down

An architecture that depends on a provider needs an emergency exit that does not. Mine is written
in the runbook:

1. **If only the IdP fails**: enrolment with an email OTP.
2. **If Cloudflare or WARP fails**: the router's WireGuard, still active and independent of both
   the cluster and Cloudflare.
3. **Travelling outside the EU**: the WAF geo rule blocks the IdP, so the weekly
   re-authentication goes through an OTP on the Cloudflare One login page, which sits outside my
   zone.

## Result

| | Before | After |
|---|---|---|
| Public home services | dozens, with SSO in front | two |
| What a scanner sees | every login page | the IdP and a JSON file |
| Requirements to reach an app | one login | identity + up-to-date device + policy + login |
| Reach of a compromised device | whatever its session can reach | only its hosts, revocable in one click |
| Configuration | dashboard | Terraform, with drift visible |
| Cost | €0 | €0 |

And the effect I did not expect: **I get in more easily than before**. A single client, always
connected, no repeated logins to every service from the phone, direct at home and through the
tunnel when away. Security that gets in the way ends up disabled; this does not get in the way.

## What I learned

- **SSO protects the login, not what is in front of it.** Publishing with SSO is better than
  publishing without it, but it is still publishing.
- **ZTNA is a scoping decision, not a tooling one.** The technical part took a day; the hard part
  was deciding what would break and accepting it in writing.
- **A new service is born private.** The default question is no longer "do I protect it?" but
  "does anyone outside really need it?". Almost never.
- **Less surface means audits that finish.** With two public hosts I can test them all from
  outside regularly. With dozens, it was unmanageable.
