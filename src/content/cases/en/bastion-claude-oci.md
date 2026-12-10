---
title: A cloud bastion with no secrets on disk
description: A remote operations environment on Oracle Cloud that survives a cluster outage, with every secret in memory and a manual unlock from my phone after each boot.
date: 2026-12-09
draft: false
kind: Platform
order: 16
stack: [Oracle Cloud, Ansible, WireGuard, Proton Pass, systemd, Kubernetes RBAC, Gatus]
result: Operations access to the homelab independent of the cluster; with the VM powered off or its disk stolen, there are no credentials to extract.
---

## Context

I also operate the homelab from my phone, through a remote working environment. That environment
ran as a sidecar inside the cluster, with two problems:

- **It restarted on every change to its Deployment** (updates, merges) and took every open
  session with it.
- **It went down with the cluster**, which is exactly when it is needed most.

Moving it out had already been rejected: admin tokens and SSH on a third party's machine. I
reopened the decision with three conditions.

## The three conditions

1. **Network over WireGuard straight to the router**, not through Zero Trust: Zero Trust access
   enters through the tunnel that runs in the cluster. Routes only to the server network;
   everything else leaves through the cloud.
2. **No secrets on disk.** Everything sensitive lives in a `tmpfs` and is loaded from the secrets
   manager after each boot, through an unlock I approve from my phone. The agent token expires
   after three months and monitoring alerts 30 days ahead.
3. **Cloud account with MFA** and a single API key: whoever controls it could clone the boot disk.

## Implementation

- An Ansible role with every tool for arm64 and **pinned sha256**.
- The environment's configuration comes from the same generator as the sidecar's: one source for
  both clones.
- A dedicated `ServiceAccount` in the cluster; two rules in the router firewall, placed ahead of
  the default-deny ones (the API appends them at the end).
- Internal names in `/etc/hosts`, not DNS: the bastion works with home DNS down and external
  monitoring keeps resolving as it would from outside.
- A heartbeat every 5 minutes to Gatus; automatic VM restart at an hour when the "locked" alert
  will not wake anyone.

## Emergency revocation

Four documented steps: delete the cluster token, the WireGuard peer and the secrets manager agent
and, if needed, stop the VM.

## What I learned

- Reversing a security decision is fine if it is done with explicit conditions, not for
  convenience.
- A secret that only exists in memory turns "someone stole the disk" into a non-incident.
