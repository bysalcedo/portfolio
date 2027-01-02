---
title: "Ansible Galaxy didn't crash: it was taken offline over a security incident"
description: "I pointed my downloads somewhere else to get unstuck and forgot about it. The next day the real reason came out, and I had to work out what I had pulled from Galaxy in December."
seoDescription: "Ansible Galaxy went offline over a security incident. How I checked what I had downloaded from Galaxy during December."
date: 2026-12-31
draft: false
format: postmortem
stack: [Ansible, Renovate, GitHub Actions, Kubernetes, supply chain]
---

On December 27 I found that Ansible Galaxy had been returning 503 errors for hours. It was blocking some
of my work, so I switched the collection downloads to GitHub and forgot about it. The next day the
Ansible community announced that this was no ordinary outage: they had taken Galaxy offline because of a
security incident.

That was when I realised what I had not checked. If someone had been inside Galaxy, what had I been
downloading from it all those weeks?

## How I found out

Renovate, the tool that proposes updates for everything I run at home, was the first to complain. It
failed twice in a row on the night of the 26th. It only looked up two Ansible collections on Galaxy, but
when a server answers with a 503 it abandons the whole run. So I got no updates at all that night, whether
they had anything to do with Ansible or not.

The next morning I could not build the container image that runs my repository's automated checks either,
because it also installed collections from Galaxy.

## What happened at Galaxy

![December timeline. At Galaxy: attack on the 7th according to Lava, taken offline on the 26th, incident disclosed on the 28th, downloads back on the 30th. In my homelab: the CI images and the bastion download collections between the 13th and the 23rd, Renovate fails on the 26th, I move to GitHub on the 27th and compare everything on the 31st](../img/en/ansible-galaxy-503.png)

Ansible has said very little. On the 28th it acknowledged the incident and explained that it had taken the
site offline, rotated credentials and invalidated every session. On the 30th it brought downloads back,
though not uploads, after inspecting everything it had stored, and it says it found no evidence of
tampering [1]. As I write this, it has not explained how the attacker got in.

The details come from Lava Security, the company that says it raised the alarm [2]. According to its
analysis, on December 7 someone uploaded several collections built to attack Galaxy itself. Whenever a
collection is published, Galaxy generates its documentation with `ansible-doc`, and that tool runs some of
the Python code that ships with the collection. The attacker used this to read the server's credentials,
which ended up in a log anyone could open. Lava counted 31 Galaxy tokens and 62 GitHub tokens.

That leaves the question of whether they also touched other people's collections. StepSecurity reviewed
1,026 versions published between December 7 and 26 and found nothing malicious, although it warns that
this is not an all-clear [3].

## What I had downloaded

I went through my logs, and it turned out I had used Galaxy during those weeks rather more than I
remembered:

| Where | What I downloaded | What I could verify |
|---|---|---|
| CI images | Four collections in each of the four images I published between the 11th and the 23rd | Everything matches GitHub |
| Bastion | Three collections, on the 23rd | Two match; I no longer have a copy of the third |
| Laptop | Nothing still installed: its Ansible dates from November and came from PyPI | Not needed |

The images worried me less, because the job that uses those collections can only read the repository. The
bastion is another matter: it is the machine I manage everything else from, and within three hours of
installing the collections it had already run code from one of them.

## How I checked

Downloading them again would have told me nothing, because Galaxy would give me what it has now, not what
it gave me then. Instead I took the copies I still had and compared them, file by file, with what GitHub
has for the same version.

The images were easy, because all four were still in the registry. Each one carries 4,266 collection
files, and I did not find a single difference.

On the bastion, `ansible.posix` and `community.library_inventory_filtering_v1` were intact too. The problem
was `community.general`: I had upgraded it from 13.4.0 to 14.1.0 on the 27th, and that wiped the old copy.
The new one is fine, but I can no longer vouch for the previous one. It helps that one of the images had
downloaded that same version 18 minutes earlier, and there was nothing wrong with it.

If you want to do the same, bear in mind that Galaxy adds a couple of manifest files to each collection
that are not on GitHub. Those will always show up as a difference.

## What I changed

The first step was to take Galaxy out of the two places that were failing: Renovate now looks up versions
on GitHub, and the image installs the collections from there. I only did it to get rid of the error, but as
a side effect I stopped using the old image a day before anyone knew anything.

That fixed the outage, but not the bigger problem. I had felt safe because my versions were pinned, and I
assumed that asking for 13.4.0 would always get me the same thing. It does not. One of the
`community.general` maintainers explained on the forum that, since at least May, you can upload an already
published version to Galaxy again and replace the existing one [4]. GitHub has a similar catch, because
tags can be moved too.

What does not change is the commit, so it is better to point straight at it:

```yaml
collections:
  - name: https://github.com/ansible-collections/ansible.posix
    type: git
    version: e98d9a0756458be1ac710988498000973889075c  # 2.2.2
```

I have been doing this with container images for a long time, pinning them by digest. It had never
occurred to me to do it with Ansible.

## If you use Galaxy too

- Find out what you downloaded between December 7 and 26, and do not stop at your own computer: check
  your images and the servers you run Ansible from as well.
- Compare it with GitHub before you upgrade anything, or you will end up like me.
- If you ever signed in to Galaxy with your GitHub account, review which applications you have authorised
  in your settings.
- If you publish collections, you will need a new token, because all the existing ones were invalidated.

## What I take from this

Next time a site I download code from goes down, I will look for an alternative, but I will also check what
I have pulled from it lately. It does not take long, and this time I did not do it until four days later.

I have also learned that upgrading erases the trail. I could verify everything in the images because I
keep the old ones; on the bastion, I could not.

And it makes little sense for two Ansible collections to cost me the updates for everything else.

## Sources

1. Ansible community, [Galaxy.ansible.com is in limited functionality mode](https://forum.ansible.com/t/galaxy-ansible-com-is-in-limited-functionality-mode/47041), notices of December 28 and 30.
2. Lava Security, [Ansible Galaxy Registry Breach: Full Technical Details](https://lava.security/blog/ansible-galaxy-zero-day-breach), December 29.
3. StepSecurity, [Ansible Galaxy Compromise: What We Verified](https://www.stepsecurity.io/blog/ansible-galaxy-compromise-what-we-verified-how-to-check-exposure), December 28.
4. Felix Fontein, [post in the same thread](https://forum.ansible.com/t/galaxy-ansible-com-is-in-limited-functionality-mode/47041/43), December 28.
