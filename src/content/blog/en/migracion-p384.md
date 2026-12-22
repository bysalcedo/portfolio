---
title: "P-384 across the homelab: migrating certificates when AI finds cracks"
description: "Why I moved my home TLS keys to ECDSA P-384, what is known about AI against RSA and elliptic curves, and what I learned migrating 46 certificates."
date: 2026-12-22
draft: true
format: articulo
stack: [cert-manager, Let's Encrypt, Traefik, Kubernetes, ArgoCD, Terraform, Cloudflare One, OpenSSL]
---

On December 5, Anthropic and OpenAI published an unusual joint statement: while testing unreleased
models, their researchers had separately found mathematical weaknesses in some of the cryptography that
protects the internet. They did not say which, or how.

Seventeen days later, 46 of the 47 TLS certificates in my homelab use ECDSA P-384 keys. This article
covers why I did it, how I ordered the work, what went wrong and what is still unsolved. It also clears
up a misunderstanding I kept running into these past weeks: **the first thing the advisories point at is
not RSA, it is 256-bit elliptic curves**.

![Timeline from September to December 2026: factoring records with AI agents, the NSA advisory, the Chrome and Let's Encrypt announcements, the Anthropic and OpenAI statement, the Certbot change and the phases of the migration at home](../img/en/migracion-p384-cronologia.png)

## What is known, and what is not

**Confirmed.** In early December the NSA published a guide of immediate actions for moving to
post-quantum cryptography [1]. It asks organizations to inventory the algorithms they use and look for
those missing from its lists. Its examples include "elliptic curves other than P-384 or P-521" and EdDSA,
which leaves out P-256 and Ed25519. The joint statement from ONCD, NSA and CISA attributes the urgency to
discoveries made by AI companies, and adds that they do not present "an immediate and widespread
threat" [2].

**The reaction.** From March 15, 2027, Chrome will reject public chains that include a certificate
authority with a P-256 key. Private PKIs are not affected by the change [3]. Let's Encrypt recommends
requesting P-384, or 3072-bit RSA [4]. Certbot switched its default curve to P-384 on December 8 [5].

**Interpretation.** Cryptographer Filippo Valsorda reads between the lines that 256-bit curves are
"likely broken or significantly weaker than we thought" [6]. It is an expert, well-argued reading, but
nobody has published a break of P-256.

![256-bit curves and RSA-2048: leave. P-384 and RSA-3072: a bridge accepted by CNSA 1.0. ML-KEM and ML-DSA: the goal](../img/en/migracion-p384-algoritmos.png)

## AI and RSA: more muscle, same algorithm

In September, two numbers from the old RSA challenge fell within 16 days. The record had stood at 829
bits since 2020.

- **RSA-260 (862 bits)**, on September 3. Eric Lu, at Cognition, used a GPU version of the general number
  field sieve, developed and operated with a coding agent. It took about 4,900 GPU-days [7].
- **RSA-896**, on September 19. Stephen Weis, at Anthropic, did it with Claude: ten days, up to 2,048
  GPUs in idle time, and about 30 GPU-years in total [8].

Weis himself sets the scope: his work does not meaningfully improve the algorithm and does not affect
deployed RSA-2048 keys. It does show that RSA-1024 is within reach of anyone with a data center full of
GPUs.

What is new is the engineering cost. Porting and operating a computation like this used to take a
specialized team, and now an agent does a good part of it.

![RSA key sizes: 829, 862 and 896 bits already factored; 1024, 2048 and 3072 with no public factorization](../img/en/migracion-p384-rsa.png)

So why leave RSA-2048? Because it no longer meets the minimum: CNSA 1.0, the NSA's classical list,
requires 3072 bits, and the guide only tolerates 2048 for legacy support. The headlines declaring it
broken offer neither a factorization nor a method.

## AI and elliptic curves: here the algorithm does change

The advantage of elliptic curves was that the best known general attack cost, roughly, the square root of
the group size. That is why short keys were enough. This autumn, that premise moved.

- A team from Bochum published a **subexponential** classical algorithm for curves over prime fields. It
  builds on a technique from OpenAI, and its authors estimate that it would only beat known attacks at
  sizes far larger than those in use [9].
- In mid-December Kaiyi Zhang, a postdoc at Tsinghua, released another one that is much faster on paper,
  mostly written with OpenAI Codex [10]. For 256 bits he estimates about 2^151 operations, against 2^128
  for the classical method: today it is **worse** in practice [11].

The fine print of the second one matters. Its provenance statement says that no part of the work has been
both checked and understood by a human. There is a formal Lean proof that an algorithm of this kind
exists, but the specific bound is awaiting human review.

So does the implication: these results apply to curves in general, P-384 included. **P-384 buys margin,
not immunity.** Zhang himself recommends it in the short term, alongside RSA-3072, on the way to
post-quantum cryptography.

## The four problems AI brings

1. **Reaction time shrinks.** Six days passed between the NSA advisory and Certbot changing its default.
   Certificate migrations used to be planned in years.
2. **Knowledge is asymmetric.** The labs have restricted their findings and are not publishing the
   methods. Since December 8, Anthropic has prohibited using Claude to develop new ways of breaking widely
   used cryptography [12]. A large group of cryptographers has asked in an open letter for defenders to be
   given access [13]. The rest of us are migrating without knowing exactly what we are running from.
3. **Verification lags behind.** A model can produce in days a proof that takes far longer to understand.
   Lean certifies that a statement follows from its assumptions; it does not replace someone understanding
   what it means.
4. **Noise grows just as fast.** While looking for sources I found pages declaring RSA-2048 broken, others
   denying it, and very few linking to the original document.

There is an irony I would rather put in writing: I planned and carried out this migration with Claude
Code. The tool I use to defend myself comes from one of the companies that found the problem.

## What I had at home

The initial inventory, on December 15, showed 49 certificates managed by cert-manager:

| Group | Count | Key |
|---|---|---|
| Public, from Let's Encrypt | 45 | RSA 2048 |
| Internal CA | 1 | ECDSA P-256 |
| Issued by the internal CA | 2 | RSA 2048 |
| Proxy default certificate | 1 | ECDSA P-256 |

The 45 public ones used RSA 2048 without anyone having decided so: it is what cert-manager issues when no
algorithm is declared. And the two P-256 keys were in the worst places: the **internal root of trust** and
the certificate that devices use to **recognize the home network**.

## Why P-384 and not RSA-3072

Both options are valid according to the NSA and Let's Encrypt. My plan chose P-384 because of Certbot's
guidance, without comparing them in depth. The comparison, done now, supports the decision:

- **The whole chain.** With ECDSA, the Let's Encrypt root and intermediate are P-384 too. With RSA, the
  intermediates are still 2048-bit.
- **Server cost.** On my laptop, P-384 signs about nine times faster than RSA-3072.
- **Client cost.** Here it loses: verifying is about eleven times slower. That is around 0.3 ms per
  signature, irrelevant on a phone but worth considering on a microcontroller.

![Operations per second: P-384 signs 6,997 times, RSA-3072 774 and RSA-2048 2,284; when verifying, P-384 does 3,153, RSA-3072 35,723 and RSA-2048 79,666](../img/en/migracion-p384-coste.png)

Against it: if the next advance hits curves in general, RSA-3072 will have aged better. Nobody outside
those labs can rule that out today.

## How the plan was structured

The change itself is two lines:

```yaml
privateKey:
  algorithm: ECDSA
  size: 384
```

The hard part is that merging them makes cert-manager reissue the certificate on the spot. **The pull
request is the renewal**, and if a client does not accept the new key, it breaks right then. Hence the
order.

![Six phases: inventory, canary, batches, internal CA, default certificate and CI check](../img/en/migracion-p384-fases.png)

Three rules held it together:

- **RSA until every real client is tested.** A browser opening the page proves nothing about the TV or a
  board with its own firmware. Six hosts were excluded from the start.
- **Least critical first.** I started with a service that is only opened in a browser and left the login
  for the last batch.
- **A phase closes with a test.** Chain validated with OpenSSL, certificates `Ready` and the service
  responding.

The plan allowed one batch a day at most. The first two went well and I lifted that limit: eleven of the
thirteen change pull requests were merged on the same day, in a little over two hours.

## What got complicated

**The CA that would not change.** The internal CA had `rotationPolicy: Never`, so that a renewal does not
invalidate everything it has signed. With that policy cert-manager cannot replace the key even if the
spec changes. It took two steps: allow rotation and issue the new CA; then lock it again and reissue what
it signs.

**Things that are only read at startup.** The service that syncs the two DNS servers loads the CA once,
when it starts. The nginx behind the error pages does the same with its certificate. In both, the Secret
was up to date and the process kept using the old one. Today a restart fixes it; at the next renewal it
will happen again, so it needs automatic reloading.

**The chicken-and-egg fingerprint.** The Cloudflare One client knows it is at home because it compares
the fingerprint of the proxy's default certificate. Changing the key changes the fingerprint, and it is
not known until the certificate exists. The solution was to issue the new one in parallel, without
serving it, and then switch both sides at once.

![Reissuing the same certificate forces you to compute the fingerprint with the gap already running; issuing another one alongside lets you know it beforehand and cuts the window to about 37 seconds](../img/en/migracion-p384-huella.png)

The window lasted about 37 seconds, and would have been shorter without a stumble: the working directory
I was going to run Terraform from was deleted when the branch was merged. The design failed safe, because
a device that does not recognize home comes in through the tunnel.

**DNS does not allow surprises.** The AdGuard certificates are served by the same process that resolves
names for the whole house. I restarted the two servers one at a time, with probes over UDP, TCP and DoT.
Each one was unresponsive for about 14 seconds while the other took over. When I checked the clients
afterwards, the logs were lying: AdGuard keeps queries in memory and writes them in batches, so I was
looking at traffic from before the change with a later arrival time.

**"Tested" was not data.** I accepted the photo app on the TV as tested. When I went through the logs, the
TV had not used that app since before the change. I repeated the test with the log in front of me, and
then it was.

**The exclusions were assumptions too.** Of the six hosts set aside, fourteen days of proxy logs showed
that several fears did not apply: the voice board did not use the host I was worried about, the DNS web
certificate was not the encrypted DNS one, and one of the TVs was not a client.

## What it solves and what it does not

**It solves:**

- No P-256 key is left in use in the internal CA or in network detection.
- 46 of 47 certificates use a key allowed by CNSA 1.0, and the public ones have their whole chain on
  P-384.
- The algorithm is a decision written in git. A CI check rejects any certificate that does not declare it,
  and exceptions live in a named list.
- The next change, which will come, already has an inventory, an order and tests.

**It does not solve:**

- **It does not protect traffic already captured.** A certificate authenticates; it does not encrypt the
  session. Against someone recording today to decrypt tomorrow, the protection is the key exchange. When I
  measured it, my proxy already negotiated X25519MLKEM768, the post-quantum hybrid, with clients that
  support it. With the rest it still accepts plain X25519, and removing that means going client by client
  again.
- **It is not post-quantum.** Against a capable quantum computer, P-384 falls just like RSA.
- **It does not cover what is not TLS.** WireGuard uses Curve25519 by design, and SSH keys are a separate
  inventory.
- **One host is missing.** Home automation stays on RSA until I see one of the phones at home working
  against P-384. The rule also holds when there is only one left.

## What I learned

- **A default is someone else's decision.** I had 45 RSA 2048 keys without ever having chosen RSA.
- **The reason behind a plan expires.** Mine, dated the 15th, said there was no known attack on P-256 and
  no rush. The labs' statement had been public for ten days. I started from Certbot's changelog and did
  not follow the thread to its source.
- **Ask the logs, not your memory.** Who uses a host, and whether a test happened, is something you look
  up.
- **Issuing and serving are two steps.** Separating them turned the most delicate change into the shortest
  one.
- **What lasts is agility.** P-384 is provisional. Let's Encrypt aims to offer post-quantum certificates,
  with ML-DSA and Merkle Tree Certificates, around early February 2027 [4]. When they arrive, the work
  will be changing those two lines and repeating the tests.

## Sources

1. NSA, [Immediate Actions to Push Toward Post-Quantum](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF), December 2026.
2. ONCD, NSA and CISA, [Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/).
3. Chrome, [Keeping HTTPS Connections Safe in Chrome](https://blog.google/security/keeping-https-connections-safe-in-chrome/), December 3, updated on the 11th, and the [Chrome Root Program announcement](https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o).
4. Let's Encrypt, [Cryptographic Algorithm Plans and Recommendations](https://letsencrypt.org/2026/12/03/crypto-algorithms.html), December 3.
5. Certbot, [5.11.0 changelog](https://github.com/certbot/certbot/blob/main/certbot/CHANGELOG.md) and [issue 10838](https://github.com/certbot/certbot/issues/10838).
6. Filippo Valsorda, [What to Make of the NSA Advisory](https://words.filippo.io/nsa-advisory/), December 2.
7. Cognition, [Factoring RSA-260](https://cognition.com/blog/factoring-rsa-260); figures from [Integer factorization records](https://en.wikipedia.org/wiki/Integer_factorization_records).
8. Stephen A. Weis, [RSA-896](https://saweis.net/posts/rsa-896.html), September 2026.
9. Akshima et al., [A Subexponential Time Algorithm for Elliptic Curve Discrete Logarithm](https://eprint.iacr.org/2026/3187), ePrint 2026/3187. Preprint.
10. Kaiyi Zhang, [Elliptic Curve Discrete Logarithms in L[1/2] Time](https://hexagonmath.org/2612.02490v1), December 15. Unreviewed preprint.
11. Scott Aaronson, [Kaiyi Zhang's (and GPT's) advance on elliptic curve discrete log](https://scottaaronson.blog/?p=10496), December 16.
12. Anthropic and OpenAI, [joint statement](https://www.anthropic.com/news/joint-statement-cryptography), December 5, and [changes to Claude's safeguards](https://claude.com/changelog/cyber-safeguards-cryptanalysis), December 8.
13. [Statement from Cryptographers](https://cryptography-letter.ai/), reprinted by [Scott Aaronson](https://scottaaronson.blog/?p=10494).
