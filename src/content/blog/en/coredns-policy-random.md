---
title: Internal DNS that failed two times out of three
description: A CoreDNS forward with a random policy across one local resolver and two public ones. The symptom showed up in document editing, far from the cause.
date: 2026-09-15
updated: 2026-12-23
draft: false
stack: [CoreDNS, Kubernetes, external-dns, Nextcloud, Collabora, Ansible]
---

## Symptom

Editing documents in the browser failed intermittently with a WOPI host authorization error.
Sometimes it opened, sometimes it did not, with nothing changing between attempts.

## Cause

CoreDNS forwarded every external query to three resolvers with `policy random`: the home router
and two public resolvers. **Only the router has the internal records** that external-dns
publishes. When a query landed on a public resolver, the file server's name did not resolve at
all, because it only existed in the internal zone. Collabora (the document server) could not call
back to Nextcloud (the file server) and logged `Failed to lookup host`, while the browser showed
an authorization error. Names that were also published externally had a quieter version of the
problem: they resolved to the public IP.

With three upstreams and only one correct, roughly two out of three upstream queries got the wrong
answer. CoreDNS also caches answers, for up to 60 seconds here, so failures came in streaks, which
made it look even more random.

![CoreDNS with policy random across three resolvers: only the home router has the internal records, the two public ones return a public IP or NXDOMAIN](../img/en/coredns-policy-random.png)

## Fix

A dedicated block for the internal zone, with sequential order:

```text
my-domain.:53 {
    forward . <local-resolver> <public-resolver> {
        policy sequential
    }
}
```

The public resolver is only a fallback for when the router is down. It is a trade-off: during that
window, internal-only names fail again. An NXDOMAIN from the router does not trigger the fallback,
because it is a valid answer.

The change lives in the Ansible template that generates RKE2's CoreDNS configuration, not by hand
in the ConfigMap: a reinstall would have wiped it. Verified with 12 out of 12 correct DNS
resolutions from the affected pods.

Collabora also has a `hostAliases` entry that pins Nextcloud's name to the internal ingress IP. It
was the first fix, before the CoreDNS change, and it stays: it covers that same window when the
router is down.

## The side effect

Once public names resolved to the internal IP, Nextcloud's **SSRF** protection started rejecting
its own OIDC login: the identity provider was now on a private IP and Nextcloud treated it as an
attempt to reach the local network. It had to be explicitly allowed with
`allow_local_remote_servers`, which relaxes that protection for the whole instance, not just for
the identity provider.

## Lessons

- `policy random` across upstreams that are **not** equivalent is a guaranteed intermittent
  failure. Upstreams in the same `forward` should give the same answer; if they can't, make the
  order explicit.
- After touching name resolution, test the login of every application with SSO: SSRF protections
  react to the IP, not to the name.
