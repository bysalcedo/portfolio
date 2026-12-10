---
title: A rate limit calibrated with data, not guesswork
description: The single rate limiting rule of Cloudflare's free plan, placed in front of the IdP login with a threshold taken from seven days of logs.
date: 2026-12-10
draft: false
kind: Security
order: 8
stack: [Cloudflare WAF, Loki, Traefik, Authentik, CrowdSec]
result: A threshold of 20 requests per 10 s, five times the real observed peak; a burst of 40 is cut in half and recovers on its own in 15 s.
---

## Context

Since all remote access to home goes through Zero Trust, the identity provider is a critical
piece: if it goes down, nobody gets in from outside. The December audit found two risks:

- The IdP's OpenAPI schema was served unauthenticated: **3.7 MB and 2.5 s of CPU** per request.
  A `curl` loop was enough to take it down.
- The endpoint that runs the login flows had no limit at the edge. Traefik's rate limit
  (100 requests/s per IP) was far too high for a login form.

## Constraints

Cloudflare's Free plan gives **one** rate limiting rule, with a fixed 10 s period and block
duration, and no filtering by method. It had to be spent in the right place.

## Decisions

- **The schema**, which nobody needs from outside, is blocked in the WAF (and is no longer
  published by the origin).
- **The rate limit rule goes on the flow executor**: it is the only endpoint that does real work
  on every login attempt.

## Calibrating the threshold

A made-up number is either useless or an outage for legitimate users. I measured in Loki the
maximum number of executor requests **per external IP in 10 s windows over 7 days**: 4. I set the
threshold at 20, five times that peak, so a slow login with retries never gets near it.

Test with a burst of 40 requests:

- 21 responses with 200 and 19 with 429.
- After 15 s, back to 200.

## Defence in depth

This rule stops traffic before it reaches home. Behind it are CrowdSec, with its brute-force
scenario for Authentik, and the IdP's own reputation policy. Each layer covers what the previous
one lets through.

## What I learned

- On a plan with scarce resources the question is not "what do I protect" but "what does each
  rule protect most".
- Thresholds are measured, not guessed. And the measurement needs to know where the real IP comes
  from: here only one of Traefik's entrypoints recorded it.
