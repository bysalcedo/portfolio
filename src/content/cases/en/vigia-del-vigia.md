---
title: Who watches the watcher
description: A Worker with a Cron Trigger that monitors the external monitor, and seven Cloudflare email alerts that depend on nothing running at home.
date: 2026-12-10
draft: false
kind: Observability
order: 11
stack: [Cloudflare Workers, Cron Triggers, Workers KV, Cloudflare Notifications, Gatus]
result: No part of the monitoring depends on what it monitors. Seven new Free-plan alerts active.
---

## Context

Home monitoring alerts over Telegram through n8n, which runs in the cluster. For the "everything
is down" case there is a Gatus instance outside, on Oracle Cloud, that probes the public services
and receives Alertmanager's heartbeat. Two gaps remained:

1. **If the Gatus VM goes down, nobody notices.**
2. **Cloudflare alerted on nothing** but the budget: not a tunnel down, not an L7 attack, not a
   service token about to expire.

## The watcher's watcher

A Worker with a **Cron Trigger every 5 minutes**:

- Queries the Gatus status API with a Cloudflare Access service token.
- After **two consecutive failures** (about 10 minutes) it alerts the on-call channel, and again
  on recovery. A single failure wakes nobody up.
- Stores state in Workers KV and **only writes on change**, to save quota.

Deployment surprise: the Worker got a 403. A Workers cron runs from any colo in the world and the
WAF's geo rule blocked it. The exception was made on the service token's client id, not on IP or
country.

## Cloudflare alerts

Seven policies, all available on the free plan:

- Health of every tunnel.
- Service token about to expire or leaked.
- Universal SSL certificate events.
- Cloudflare incidents filtered to the products I use: Tunnel, WARP, Access, Gateway and Workers.
- Security Insights.
- L7 DDoS attacks.

**By email, not by webhook to n8n**: n8n goes down with the cluster, which is exactly when the
alert matters most. The API has no test-send mode; it was verified by reading back the created
policies.

## Result

Three independent alerting paths: the cluster's, Gatus outside, and Cloudflare's. Each one watches
the previous one and none shares dependencies with what it watches.

## What I learned

- The useful question is "what has to fail for me not to find out". If the answer is a single
  thing, a watcher is missing.
- Free-plan quotas shape the design: write to KV only on transitions.
