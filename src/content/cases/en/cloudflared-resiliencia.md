---
title: The tunnel all remote access depends on
description: With Zero Trust, all remote access goes through cloudflared. Three replicas, a liveness probe that does not kill itself during a WAN outage, no CPU limit and its configuration in Terraform.
date: 2026-12-09
draft: false
kind: Platform
order: 20
stack: [Cloudflare Tunnel, Kubernetes, PodDisruptionBudget, Prometheus, Terraform]
result: The tunnel survives a drain, a WAN outage and a large download; its remote configuration is versioned.
---

## Context

After closing home to the internet, **all** remote access (WARP, the IdP login, the live card on
this site) goes through the `cloudflared` pods. It became the most critical component in the
cluster, with a configuration designed for when it was not.

## What I found

**The liveness probe took the tunnel down on every WAN outage.** It pointed at `/ready`, which
fails while there is no connection to the edge. An internet outage longer than 30 seconds
restarted **every** pod at once, and Kubernetes backoff delayed reconnection after the WAN was
already back. The probe turned an external problem into a longer internal one.

**A CPU limit that capped throughput.** At 500m, a download over WARP stalled at about 200 Mbps on
a 1 Gbps fibre line.

**Replicas without guarantees.** Nothing stopped a drain from evicting several at once or the
scheduler from packing them on one node.

## Changes

- **Liveness on `/healthcheck`**, which only checks that the process is alive. `/ready` stays as
  the readiness probe, where it belongs.
- **Three replicas, one per worker**, with a `PodDisruptionBudget` of `minAvailable: 2` and a
  system `priorityClass`.
- **No CPU limit**, with a request. On a network component, a CPU limit is a throughput ceiling.
- **A degraded-connections alert**: 12 nominal (four per replica); fewer for a while is a warning
  before it becomes an outage.
- **The tunnel's remote configuration imported into Terraform.** The first plan only imported the
  existing version, with no changes. From then on, a change in the dashboard shows up as drift.

## What I learned

- A liveness probe that depends on something external is an elegant way to multiply outages.
  Liveness asks "am I alive?", not "is the world OK?".
- When a component's importance changes, its configuration needs reviewing even if nobody has
  touched it.
