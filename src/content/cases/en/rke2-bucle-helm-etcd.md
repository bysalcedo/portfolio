---
title: The loop that tripled etcd in 22 hours
description: A minor RKE2 patch left two Jobs relaunching every 4 seconds. A fragmentation alert caught it, not an error alert. Fix, new alert and an upstream issue.
date: 2026-12-07
draft: false
kind: Incident
order: 19
stack: [RKE2, Helm 4, etcd, Prometheus, Ansible]
result: etcd database from 318 MB down to 64 MB; a new alert that catches a loop like this in 30 minutes instead of 22 hours.
---

## Context

An RKE2 patch upgrade, from v1.37.2 to v1.37.3, one node at a time with the playbook. All green:
six nodes `Ready`, etcd healthy, applications in sync. It was considered done.

## The signal

22 hours later `etcdDatabaseHighFragmentationRatio` fired. No error alerts, no pod down.
Investigating why etcd was fragmented:

- The database had grown from **114 to 318 MB** (48 to 150 MB in use).
- `kube-system` had piled up **16,000 events**.
- Two system charts had **about 18,800 failed revisions each**.

## Root cause

`HelmChart` resources with `takeOwnership: true` were generated with `SERVER_SIDE=false` and
`FORCE_CONFLICTS=true`. Helm 4 rejects that combination, and `failurePolicy: retry` relaunched
the Job **every 4 seconds**. The failure itself was harmless to the service: the loop was what did
the damage.

## Fix

1. A `HelmChartConfig` with `forceConflicts: false` for both charts, deployed by the Ansible role
   on the three control plane nodes.
2. Checking that the releases reinstalled without touching the CRDs or the resources they manage.
3. A manual etcd defrag once usage dropped below 70 MB: 64 MB per member.
4. Reports filed on the RKE2 and helm-controller repos.

## Never again without seeing it

The real failure was not the bug but taking 22 hours to see it. A new alert,
`APIServerJobsEnBucle`: more than **300 Job creations per hour for 30 minutes**. The cluster's
normal baseline is at most 52 per hour; the loop was creating about 1,800.

## What I learned

- "All green" after an upgrade looks at state, not at rate of change. A looping controller keeps
  state stable while filling etcd.
- An indirect alert (fragmentation) saved the day. The direct alert (creation rate) is the one
  that should have existed, and the baseline to calibrate it came from Prometheus, not intuition.
