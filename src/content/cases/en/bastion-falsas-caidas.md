---
title: Two outages that were not outages
description: Transfers hanging while ping stayed green, and hosts that stopped answering SSH right after an upgrade. Neither the network nor the hosts were broken.
date: 2026-12-10
draft: false
kind: Networking
order: 17
stack: [WireGuard, UniFi IPS, OpenSSH, Terraform, Oracle Cloud]
result: MTU pinned and SSH connections grouped. Two diagnoses documented so next time they take minutes.
---

## Context

Right after setting up a bastion on Oracle Cloud, connected home over WireGuard, two failures
appeared that looked like network or host faults. Neither was.

## Case 1: ping works, everything else hangs

**Symptom.** Health check green, `ping` answering, SSH logging in. But a large `git pull`, a
`kubectl` with a lot of output or a file copy hung with no error.

**Diagnosis.** `ping -s 3000` did not get through. The WireGuard interface had an **MTU of 8920**:
`wg-quick` derives it from the cloud NIC, which uses 9000-byte jumbo frames. Over the internet,
every packet larger than about 1420 bytes was lost, and with no ICMP coming back path MTU
discovery could not correct it.

**Fix.** MTU 1420 pinned in the configuration. Tested live first with `ip link set mtu`: pings
from 1500 to 8000 bytes go through.

## Case 2: the host "dies" after the upgrade

**Symptom.** After updating the hypervisors from the bastion, two of them stopped answering SSH.
Right after an upgrade, the obvious conclusion was that something had gone wrong.

**Diagnosis.** Ping and the web UI of those hosts were still alive; only port 22 timed out. The
router's IPS events showed `THREAT_BLOCKED` from the bastion's IP: about 10 SSH connections in 5
minutes look like a brute-force attack. Terraform, which keeps its state over SSH, opened another
8 per operation and triggered it as well.

**Fix.**

- One SSH session per host, with the work sent as a script.
- Multiplexing (`ControlMaster`) in front of Terraform.
- A plan to move Terraform state to an S3 backend and remove the problem at the root.

## What I learned

- "Ping works" proves nothing about large packets. `ping -s` with a size above the expected MTU is
  the first test when transfers hang.
- If one port dies while the rest of the host stays alive, look first at what is in between:
  firewall, IPS, rate limits. Both went into the runbook as gotchas.
