---
title: Closing home to the internet without losing access
description: From dozens of published services to two. Everything else only from devices enrolled in Cloudflare One, with per-user policy and a minimum OS version.
date: 2026-12-04
draft: false
kind: Identity and network
order: 9
stack: [Cloudflare One, WARP, Gateway, Cloudflare Tunnel, Terraform, Authentik]
result: Only two home hostnames public; 38 private routes, with policies in Terraform and per-device OS checks.
---

## Context

The home services (photos, cloud storage, home automation, office suite) were published through a
Cloudflare Tunnel with SSO in front. It worked, but every published service is attack surface: a
bug in the app or in the authentication layer is exposed to the whole internet.

## Goal

That only the essentials are visible from the internet:

- **The IdP**, because it authenticates the Zero Trust access itself.
- **A read-only endpoint** that feeds the live card on this website.

Everything else, reachable only from devices enrolled in WARP.

## Design

- **Private hostname routes** on the tunnel: the name resolves to a Cloudflare IP and only a WARP
  client reaches the origin.
- **Per-user Gateway policies**: I reach everything; another person at home reaches only the five
  apps they use, filtered by SNI.
- **Client checks**: a minimum operating system version per platform. A device that is not up to
  date falls into the default block.
- **Everything in Terraform**, with the tunnel configuration imported so that a manual change
  shows up as drift.

## Problems along the way

- **Everything fell into the default block during the pilot.** Gateway rewrites Cloudflare's
  initial IP to the real origin IP before evaluating network policies. The allow policy only
  matched the initial range: 42 blocks against the home proxy. The policy now admits the real
  destination.
- **The Terraform plan never converged.** The API returns the session duration as `168h0m0s`; I
  declared it as `168h`. Same value, endless diff.
- **Accepted trade-off**: public share links for photos and cloud storage stop working. It was
  documented as a known cost.

## Result

- Two public home hostnames; everything else, 38 private routes behind WARP.
- A new service is not published: it goes into the private hostname list and, if someone else
  uses it, into their policy.
- A runbook with an *Emergency* section: what works outside the EU, how to get in if the IdP is
  down.

## What I learned

- Zero Trust is not a product but a scoping decision. The hard part was deciding what would break
  and accepting it in writing.
- A Terraform plan that never converges is a bug, even if it changes nothing: it hides the real
  drift.
