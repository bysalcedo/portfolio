---
title: DNS and email hygiene in an afternoon
description: MTA-STS served by a Worker, TLS-RPT reports, CAA and fourteen orphaned records deleted one by one after checking nothing used them.
date: 2026-12-10
draft: false
kind: Security
order: 12
stack: [Cloudflare DNS, Cloudflare Workers, MTA-STS, TLS-RPT, DMARC, CAA, cert-manager]
result: MTA-STS policy published, CAA restricted to the CAs in use and 14 records from old tests removed without breaking a single certificate.
---

## Context

The December audit flagged what piles up in a DNS zone over the years:

- **No CAA**: any certificate authority could issue for the domain.
- **Email without MTA-STS**: an on-path attacker could force delivery in plaintext.
- **Leftovers**: 14 ACME challenge and custom hostname records from old tests.

## Serverless MTA-STS

MTA-STS requires serving a policy file over HTTPS on its own subdomain. Instead of running a
service, a **Worker with a custom domain** returns it:

- The allowed MX hosts (the email provider's) and `testing` mode with a one-day `max_age`.
- A policy TXT record with an `id` that changes on every version.
- **TLS-RPT**: remote servers send daily reports of TLS failures.

The host was added to the WAF geo rule exception: mail servers outside Europe read it. Moving to
`enforce` is scheduled after a few weeks of clean reports, with the risk noted: if the provider
changes its MX hosts and the policy does not follow, mail gets rejected.

## CAA

- `issue "letsencrypt.org"`: the CA used by cert-manager and by the home appliances.
- `iodef` to my own address for incident notifications.
- Checked with `dig CAA` that Cloudflare only adds the CAs of its edge certificate. All 47
  cert-manager certificates stayed `Ready` with no pending challenges.

## Leftovers

Every record was checked before deleting it:

- Is there a live cert-manager `Challenge`? No.
- Does external-dns write to this zone? No (its provider is the router).
- Does any public hostname depend on that challenge? No.

Kept on purpose: the validation CNAME for the edge certificate, the VPN's DDNS record and every
search engine and email verification. A full copy of the zone before the first deletion.

## Pending, on purpose

DMARC `p=reject` and SPF `-all` wait for four weeks of clean reports. Hardening email without data
is the fastest way to lose legitimate mail.

## What I learned

- A Worker is the cheapest way to serve a well-known file with a valid TLS certificate.
- Deleting DNS records is easy; knowing what depends on each one is the actual work.
