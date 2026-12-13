# Architecture

## State ownership

`src/simulation/types.ts` defines the shared serializable model. The simulation core has no DOM, React or network dependency. `createWorld` constructs a seeded world; `tickWorld` advances it; `applyCommand` validates and applies creator interventions; `getMetrics` derives summaries; `validateWorld` checks loaded state.

`simulation.worker.ts` owns the active world and command queue. Main-thread commands contain a session ID. Outgoing snapshots contain that session and a sequence number, so stale responses cannot replace a newly generated world. Pause and speed are runtime controls; all gameplay mutations happen between fixed ticks. Queued interventions are included in saves.

The worker sends full, bounded snapshots at 5 Hz for the initial 50-person world. This is an explicit first-release tradeoff for simpler consistent inspection; replace terrain and unchanged entity payloads with deltas if profiling shows transport overhead at larger populations. Rendering never changes simulation data.

## Scheduling

1× targets ten simulation ticks per real second. 2× and 5× perform more of the same ticks, never larger timesteps. A bounded catch-up accumulator protects the interface. Under load, simulated time slows instead of skipping simulation rules. The dashboard shows measured throughput, not a promise that requested acceleration is achieved.

The worker yields after a small processing budget. Decision/pathfinding cost belongs to the engine; frame rendering is independent. Hidden tabs pause to avoid misleading claims of continuous background execution.

## Persistence

A save envelope has a format identifier, schema version, timestamp, authoritative world and pending command queue. Snapshot requests are handled between tick calls. Manual and automatic saves use separate IndexedDB slots. Transactions copy the old slot to its recovery slot and replace it atomically. Failed transactions leave the old save intact. Files over 20 MB are rejected before parsing. The worker validates imported state before replacing anything.

Reproducibility is scoped to the same engine version and supported JavaScript runtime. Seeded RNG state and ongoing actions are serialized. No optional AI is used by this implementation. Wall-clock save timestamps and performance telemetry do not affect simulation decisions.

## Presentation

`WorldCanvas` draws terrain, buildings and inhabitants from real state. React provides the World view, Observatory, Build room, controls, citizen inspector and chronicle. Charts use sampled simulation history. The Build room reads `public/build-status.json`; it shows manually maintained development facts with an update timestamp, not fabricated live coding activity.

## Extension seams

Add new simulation mechanisms through explicit typed state and deterministic systems. Build business accounting on actual inventory transfers, governance on community membership and resources, and generations on safe identity/ownership handling. Add schema migrations before changing persisted state. Optional models must submit validated intentions, not directly mutate state. Every story summary should remain linked to recorded evidence.
