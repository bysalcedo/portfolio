---
title: Updating the hypervisors in a cold maintenance window
description: Three Proxmox hosts and six Kubernetes nodes updated in a single planned outage, with a custom playbook, a quorum-aware shutdown order and a boot that took longer than expected.
date: 2026-12-02
draft: false
kind: Operations
order: 18
stack: [Proxmox VE, Ansible, RKE2, etcd, ZFS, UniFi, Loki]
result: Three hosts and six nodes on a new kernel in a 25-minute outage; the patching playbook's first run, clean, in 2 min 19 s.
---

## Context

The cluster runs in VMs on three Proxmox hosts. Patching a host live means migrating or stopping
its VMs, and the six Kubernetes nodes also had a new kernel pending. Instead of nine staggered
reboots, a **cold window**: everything down, everything patched, everything up.

## Preparation

- An etcd snapshot and a check that no Velero backup was running.
- **Phase 0.5**: home DNS lives in the cluster. Before shutting down, the router's DNS redirect is
  relaxed and the operations laptop gets an external resolver. Verified with a GET, not assumed.
- A baseline of the hosts (IOMMU groups, passthrough GPU, iSCSI) to compare afterwards.

## Execution

| Step | Result |
|---|---|
| Shutdown | workers cordoned, the etcd leader last |
| Patching | new playbook: `--check` and apply in 2 min 19 s, about 70 packages per host |
| Boot | SSH after 60 s; 6/6 nodes `Ready` in 3 minutes |
| Hosts | watchdog on all three, journal reaching Loki, GPU in its group |

## What did not go to plan

**The boot took 13 minutes to settle.** With the ZFS ARC cache empty and about 100 containers
being created at once, containerd looped on `context deadline exceeded`. I/O pressure on the three
workers sat at 70-85 %, and one host's NVMe ran at 140 IOPS with 70 ms writes. I ruled out
temperature, scrub and trim. It recovered on its own; deleting pods does not speed it up.

**Two knock-on effects:**

- The IdP's LDAP outposts started before the server, ran out of retries and were left without
  configuration: `rollout restart`.
- The router DNS was reverted before the primary resolver answered: 4 minutes of slow DNS.

## What changed

- A new runbook rule: **do not revert DNS until the primary resolves**.
- The NVMe (61 % of its life used) is flagged as the bottleneck for cold boots.
- A real outage of 25 minutes, much longer than the previous window, with the cause identified.

## What I learned

- A cold window is shorter and more predictable than nine live reboots, as long as the shutdown
  and boot order respects quorum and DNS.
- A playbook with `--check` turns the riskiest part into the most boring one.
