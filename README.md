# GENESIS

An autonomous artificial civilization you can observe, inspect and influence. Built as a local-first browser game with a live observatory and a build room for following development.

## Run locally

Requires Node.js 22.12+ (Node 24 LTS recommended) and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually http://127.0.0.1:5173. No account, API key or backend is required. After installation, all game assets and core logic are local.

```sh
npm test          # deterministic engine and invariant tests
npm run build    # TypeScript check and production build
npm run preview  # serve the production build locally
npm run test:e2e  # essential browser flows; requires Playwright Chromium
```

Install the browser for tests with `npx playwright install chromium` if needed.

## Play

- Observe autonomous inhabitants gathering, eating, resting, trading, socializing and building.
- Click a citizen or use the citizen list to inspect needs, traits, decisions and memories.
- Drag to pan; scroll to zoom. Camera controls are available on the map.
- Pause, advance one tick or use 1×/2×/5× speed. Space toggles pause outside text inputs.
- Choose a creator tool and click the world to add resources, introduce a drought, plant woodland or spawn a settler. Interventions queued while paused apply on the next step.
- Open the Observatory for metrics derived from the actual world and recorded history.
- Open the Build room for the latest development snapshot. It is not an autonomous coding service; the coding session updates this file.

## Saves and persistence

Manual saves and one-minute autosaves use separate IndexedDB slots in this browser, at this origin. Autosaving never overwrites your manual save. Use “Load saved world” for the manual slot and “Load autosave” for the automatic slot. Export JSON for a portable backup. Import validates the file before replacing the active world. A load starts paused. Creating a new world replaces the active world, so save or export first.

Saves are local to the browser profile and exact site address (including the port). Clearing site data removes them. The last previous save is retained in the local database as a recovery copy. Closing the tab stops simulation; there is no invisible cloud process. Hidden tabs pause and require manual resumption. Keep the tab open and visible to watch the world evolve.

## Architecture

React renders the UI. An original Canvas 2D renderer draws the world with no remote assets. A Web Worker runs the deterministic TypeScript simulation at fixed 100 ms ticks. UI commands enter the worker and apply at tick boundaries. Bounded snapshots update the display five times per second; drawing and simulation clocks are independent.

See [the architecture notes](docs/ARCHITECTURE.md), [implementation status](docs/PROGRESS.md), and [the complete vision](GENESIS.md).

## Scope

This is an evolving playable foundation, not the complete long-term civilization described in the master prompt. Detailed businesses, institutional politics, reproduction and optional language-model enrichment are subsequent systems. The base game never depends on a language model or paid service. Visual citizens and dashboard metrics represent simulation state; the chronicle reports recorded events.

No deployment or remote hosting is required. GitHub stores the source; running a public game server is a separate choice.
