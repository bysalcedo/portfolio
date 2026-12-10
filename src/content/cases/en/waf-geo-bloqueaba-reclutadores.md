---
title: The WAF that blocked the people who wanted to read me
description: The geo rule protecting home left LinkedIn without a preview, Googlebot with a 403 and my own monitor locked out. Exceptions by host and identity, not by country.
date: 2026-12-10
draft: false
kind: Security
order: 15
stack: [Cloudflare WAF, Verified Bots, Cloudflare Access, Google Search Console]
result: The website and its crawlers get through; the rest of the zone keeps blocking outside the EU and challenging outside Spain.
---

## Context

The zone has two geo rules in the WAF: **block outside the EU** and **challenge outside Spain**.
For home services they make sense: nobody outside needs to get in. But this website lives in the
same zone, and its audience is exactly the opposite.

## Three symptoms, one cause

1. **LinkedIn without a preview.** The Post Inspector got a 403: my profile linked to the site and
   showed a bare link. Any recruiter outside Spain saw a captcha.
2. **A monitor failing for no reason.** The Worker that watches Gatus got a 403. A Cron Trigger
   runs from any colo in the world, not from the nearest one.
3. **Search Console reported a 403** on the live card endpoint. Googlebot crawls from the United
   States.

## The fix

Narrow exceptions, not looser rules:

- **The website and `www`**: excluded from both rules. It is public content by definition.
- **The live card endpoint**: only the exact path, and for the rest of the host only verified
  bots (`cf.client.bot`). Googlebot now gets a clean 404 and drops the URL.
- **The monitor**: by identity, using its Access service token client id from the header. Not by
  IP or country, which mean nothing in Workers.
- **The email MTA-STS policy**: mail servers all over the world read it.

## Verification

- LinkedIn Post Inspector with a full preview.
- The 403 disappeared from Search Console.
- From outside the EU, every other host in the zone is still blocked.

## What I learned

- Geo rules protect a homelab well and punish a public website. If they share a zone, every new
  hostname meant for outside visitors needs the exception from day one. That became a process
  rule.
- An exception by identity (a token or a verified bot) is far narrower than one by geography.
