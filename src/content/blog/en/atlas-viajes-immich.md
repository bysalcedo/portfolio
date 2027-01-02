---
title: "Atlas: the trips in my Immich library on a 3D globe"
description: "I wanted to see my photos by trip without sorting them by hand. The hard part was not drawing the globe, but working out where a trip starts when almost half the photos don't say where they were taken."
seoDescription: "I wanted to see my Immich photos by trip without sorting them by hand. How I built Atlas, a 3D globe that works out where each trip begins."
date: 2027-01-02
draft: false
format: articulo
stack: [Immich, TypeScript, Node.js, three.js, D3, Docker]
---

I keep my photos in Immich, on a server at home, and it works very well when I am looking for a particular
picture. What I missed was being able to look at my trips: open one, follow the route and go through the
photos of each day, without having made an album for every getaway first.

So I built Atlas, a web app that reads the library, works out by itself which photos belong to a trip and
puts them all on a 3D globe. Open one and you get a map with its stops and the photos sorted by day, and you
can also play it full screen. I have just published the code on
[GitHub](https://github.com/bysalcedo/atlas).

![Atlas with a trip to Japan selected: title, dates and buttons on the left, the globe with an arc from home on the right, and cards for every trip at the bottom](../img/en/atlas-viajes-immich-globo.png)

The screenshots in this article come from the demo, with made-up trips and drawn landscapes, because I did
not feel like showing my own photos to explain the project.

## First you need to know where home is

To tell whether someone is travelling, you need to know where they left from. I could have asked, but I
preferred the app to work it out: it splits the map into areas of about 10 km and, for each year, picks the
one with photos on the most distinct days.

There is a reason for counting days rather than photos. You can take hundreds of pictures at a wedding in
one afternoon, and that does not make it your home. Doing it year by year also means that moving house does
not ruin the result.

That was not enough, because every visit to family showed up as a new trip. Now, when you go back to a place
six times or more, Atlas takes it as somewhere you usually go and stops counting it. Whatever is more than
60 km away from all of that, and continuous in time, is a trip.

## Almost half the photos had no location

The first version only looked at GPS, and it seemed to work until I noticed what was missing. Of the 13,592
photos and videos that Atlas considers in my library, 6,332 have no coordinates, mostly because the camera
has no GPS. One of the trips was missing 2,250 photos and its entire first day.

The way out was to use the time. If the camera took a photo at five and the phone took another at ten past
five, they are most likely from the same place, so each photo without a location goes next to the closest one
in time that has it.

The catch is that hardly anyone changes the clock on their camera when they travel. Cross the Atlantic and
the phone adjusts itself while the camera stays on home time, so breakfast may turn up in the middle of the
afternoon. That is why Atlas compares the actual instants and then gives the camera photo the time zone of
the phone that was next to it.

## When a trip ends

If there is a photo at home, the trip is over. The tricky part is what to do when several days go by without
a single geotagged photo, because you may have gone back or you may just not have taken your phone out.

A fixed limit always failed one way or another, and what has worked best is looking at the map. Nobody goes
back to Spain to sleep between two cities in Japan, so up to seven days of silence are accepted there. But if
you were practically driving past your own house between the two photos, a day and a half is enough to treat
them as separate trips.

These rules have automated tests, but those only cover the cases I have already thought of. Whenever I change
the detection I also compare the list of trips before and after with the real library, which is where the
extra ones show up.

![A trip open in Atlas: the map of the route from Tokyo to Hiroshima and, next to it, the photos of the first day](../img/en/atlas-viajes-immich-ruta.png)

## What never leaves the server

An app that knows where you live and when you are away deserves some care, and this is what Atlas does:

- The map ships with the app. With one of the usual map services, every time you opened a trip they would
  know which area you were looking at.
- The Immich key stays on the server and only needs read permissions.
- Only photos that belong to a trip can be requested, not the rest of the library.

What it does not have is users or a password. Mine sits behind Authentik, and anyone who installs it needs
to put something similar in front: if it is left open, whoever reaches it will see the photos.

## How it is built

The server is Node with no dependencies and it stores nothing on disk: it reads the library at startup and
goes over it again every six hours. The globe uses three.js and the route maps use D3. It all fits in a small
container that needs no database.

Most of the code was written by an AI. That makes the visual side go very fast; what took the most back and
forth was the detection, because to know whether a trip has been cut in the right place you need to have
been on it.

## If you want to try it

The demo runs without Immich, on Node 24 or later:

```bash
git clone https://github.com/bysalcedo/atlas.git && cd atlas
npm ci && npm run demo
```

To use it with your own library there is a Docker Compose example in the
[README](https://github.com/bysalcedo/atlas#docker-compose). It is available in English and Spanish under the
AGPL-3.0 license, and for now the image is amd64 only.

So far I have only tried it with my own photos, so it will surely get things wrong with others that I have not
seen. If you install it and it splits a trip in two or makes one up, tell me in an
[issue](https://github.com/bysalcedo/atlas/issues), without real coordinates or photos. And if you feel like
contributing, I have left a couple of small tasks open, such as the ARM image.
