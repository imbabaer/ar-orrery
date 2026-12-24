# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A WebXR/AR orrery: fictional star systems rendered with three.js, forked from dumitrux/solar-system-threejs (the README describes the original project). Plain static site: no bundler, no build step, no tests, no linter. `package.json` lists `three` but nothing imports it from `node_modules`; three.js and its addons are vendored in `js/libs/` (do not edit those).

## Running

Serve the repo root over HTTP (ES modules won't load from `file://`):

```
http-server --cors -o -c-1        # or: python3 -m http.server 8080
```

Open `http://localhost:8080/` for the sphere picker, or the viewer directly at `orrery.html?system_name=<key>`, where `<key>` is a top-level key of `systems` in `js/sceneSubjects/systems.js` (currently `doomspace`, `realmspace`). An unknown or missing `system_name` falls back to the first system. AR (`ARButton`) needs a WebXR-capable device and a secure context (HTTPS or localhost). `.vscode/launch.json` attaches Chrome to `localhost:8080`.

## Architecture

- `index.html` is the landing page: `js/landing.js` draws one clickable crystal sphere per `systems` entry (using its textures and optional `tagline`) over a phlogiston shader, and forwards old `index.html?system_name=` links to `orrery.html`.
- `orrery.html` loads `js/LoadPage.js` (classic script, hides the `#loading` splash on button press) and `js/main.js` (module entry; imports pull in the rest).
- `main.js` creates `SceneManager(canvas)` and wires resize.
- `SceneManager.js` builds scene/renderer (`xr.enabled = true`)/camera, appends the AR button, reads `system_name` from the URL, sets the splash title, instantiates **scene subjects** from that system's config, and runs the single loop via `renderer.setAnimationLoop` (updates + render, desktop and XR).
- **AR scale:** the camera sits in a `dolly` group. WebXR applies the device pose inside the camera's parent, so on `sessionstart` the dolly is scaled to `AR_START_SCALE` scene units per meter (1:500) and offset so the sun is `SUN_AHEAD` m in front of the start pose; two-finger pinch on the dom-overlay calls `setArScale` (zoom around the sun). Scene units and orbits never change; the sun light intensity is divided by scale² because three lights in view space; `sessionend` resets dolly and camera. Shaders that need distances must use world space (`cameraPosition`), not view space, which is in meters in AR (see `Stars.js`).
- **Scene subject pattern** (`SceneSubjectTemplate.js`): a constructor taking `scene` (plus options) that adds objects to it, and a `this.update(time)` method. Add new scene content this way and register it in `createSceneSubjects`.
- **Systems are data-driven.** Each entry in `systems.js` has:
  - `planets[]`: `name, size, distanceX, texture, rotationSpeed, revolutionSpeed, revolutionSpeedOffset, revolutionTiltAngle (deg), selfTilt, moons[]` (moons take the same fields).
  - `stars[]`: option objects for `Stars` (`center, rotation, radius, numStars, bodyType` from `BodyType`, `hueSpectrum, satSpecturm` [sic], `lightnessSpectrum, sizeRange, capsuleHeightFactor`); `{}` gives the default grey starfield.
  - `sun`: used by both `SolarSystem` (mesh: `name, size, texturePath, illuminated`) and `SunLight` (point light: `color, intensity`).
  - `ambient`: `color, intensity` for `AmbientLight`.
  Adding a system means adding a key here; no code changes.
- `SolarSystem.js` builds a group with the sun, one orbit `Group` per planet (rotated each frame for revolution/tilt), nested moon orbits, and orbit lines. Every system must define `planets` and `sun`.
- Textures live in `assets/textures/` (fantasy system textures in `assets/textures/fantasy1/`).

## Known quirks

- Star `rotation` in `systems.js` is applied as radians even though the values look like degrees; existing systems are tuned that way.
- Textures are tagged `SRGBColorSpace` (in `SolarSystem.js` `createBody`); set the same on any new texture you load.
