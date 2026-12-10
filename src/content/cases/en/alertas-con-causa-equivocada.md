---
title: Alerts that got the what right and the why wrong
description: A restore test reporting "0 bytes free" with 2.2 TB free, and a log agent that re-read everything after each restart. Two correct alerts with a false diagnosis.
date: 2026-12-10
draft: false
kind: Observability
order: 21
stack: [Grafana Alloy, Loki, Velero, Kubernetes CronJobs, Prometheus]
result: Both alerts now state the real cause; Alloy no longer drops hundreds of thousands of lines on every rollout.
---

## Context

Both showed up around upgrades: RKE2's and the Alloy chart's. Blaming the upgrade was the easy
answer. In both cases the alert was right (something was failing), but the message pointed to the
wrong conclusion.

## Case 1: "0 bytes free"

**Symptom.** The weekly Velero restore test failed as critical: the test storage had no space. The
NAS had **2.2 TB free**.

**Cause.** The test launches a probe pod to measure space. With a worker saturated by the upgrade,
the pod did not reach `Succeeded` within 180 s, and the function returned `0` when it got no
answer. "I don't know" became "there is no space".

**Fix.** With no result, it returns empty; it retries once; and if it fails, the error says the
probe did not respond, not that the disk is full.

## Case 2: logs dropped on every rollout

**Symptom.** After updating Alloy, `AlloyDescartandoLogs` fired: about **280,000 entries
rejected** by Loki across three nodes, with `400 entry too far behind`.

**Cause.** Alloy kept the read positions of the log files in an `emptyDir`. Every new pod
(upgrade, rollout or drain) started from scratch and re-read all of `/var/log/pods`. Loki rejects
anything older than an hour, so there were no duplicates, but there was a storm of errors and the
alert on every maintenance. It had always been like that; the upgrade only made it visible.

**Fix.** Positions go to a `hostPath` on the node, which outlives the pod.

## What I learned

- **A default value on an error path is a lie.** Returning 0 when there is no data turns a timeout
  into a false diagnosis.
- Timing correlation with an upgrade is not causation. In both cases the upgrade only created the
  conditions for an old fault to show.
- Fixing the alert message matters as much as fixing the cause: the next diagnosis starts there.
