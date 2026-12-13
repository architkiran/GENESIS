# GENESIS
## Master prompt: an autonomous artificial civilization

Use this file as the project brief for Claude Code or Codex. Read it fully, inspect the working repository, then begin implementation. This is a build directive, not a request to produce another proposal. In an empty repository, scaffold the application. In an existing repository, preserve working features and adapt the structure below. Follow applicable repository instructions and permission boundaries.

## 1. Mission and product vision

Build GENESIS: a persistent, procedurally generated world inhabited by autonomous individuals with needs, personalities, memories, relationships, possessions, skills and ambitions. The player creates the conditions, observes society and intervenes in its environment. Agents make their own choices.

The reason to build this is curiosity and enjoyment. It should be fascinating to leave a world running, return and discover that a farmer became a merchant, a shortage changed trade routes, two communities cooperated, or an unpopular government lost support. Those outcomes must arise from interacting systems rather than predetermined story beats.

Draw inspiration from WorldBox's immediacy, RimWorld's personal stories, The Sims' inhabitants, Civilization's societal scale, Dwarf Fortress's systemic depth and generative-agent experiments. Create an original visual identity and implementation; do not copy their assets.

Five commitments:

- **Emergence:** encode mechanisms and incentives; let outcomes vary.
- **Autonomy:** inhabitants act for understandable individual reasons.
- **Interactivity:** observation is enjoyable, and interventions have traceable consequences.
- **Visual excellence:** make a premium simulation game with the world as its centerpiece.
- **Zero mandatory service cost:** the complete core experience runs locally without accounts, API keys, subscriptions or hosted infrastructure.

The long-term vision includes businesses, families, alliances, institutions, elections, conflict, inheritance and generational change. Earn that complexity through finished, playable phases. Do not make every ambitious feature a prerequisite for the first release.

## 2. First playable experience

Start with a single-player browser application, a seeded 96×96 tile world and approximately 50 inhabitants. Use a readable 2D top-down or shallow isometric presentation; choose one and keep it consistent. Prioritize the complete loop:

1. Generate a world containing water, fertile land, forests, paths, resource sites and a small settlement.
2. Watch inhabitants gather food and wood, eat, rest, transport goods, trade and construct shelter.
3. Select someone to see their needs, inventory, current action, goal and recent experiences.
4. Pause, step or accelerate time; pan and zoom; follow an inhabitant.
5. Reduce a food source or add resources and observe decisions change.
6. Save, reload and resume the same world.

The initial economy can use a small seeded currency supply and simple bilateral trade. Politics, reproduction, elaborate businesses, combat and language models belong in later phases. The first version must already be interesting without them.

Default deliverable: a working local application, documented launch commands, meaningful checks, and an honest list of implemented and deferred systems. Do not stop after scaffolding, static screens or a design document.

## 3. Simulation contract

### Time, determinism and authority

- Use a fixed simulation timestep independent of rendering. Initial target: 10 ticks per second at 1×. Define the mapping from ticks to in-world hours in configuration.
- Provide pause, single-step and 1×/2×/5× controls. Acceleration runs more simulation ticks; it must not enlarge the timestep and change the rules.
- Use seeded pseudorandom generators with serialized state. Avoid wall-clock time and unseeded randomness in the simulation core.
- Use stable entity ordering and explicit tie-breaking. Identical engine version, seed and tick-stamped commands must produce identical state hashes in the supported runtime.
- The simulation owns all world state. UI actions enter a validated command queue and apply at tick boundaries. Rendering never mutates simulation state.
- Record commands and meaningful domain events. Replay begins from a matching snapshot or initial seed/configuration; prose summaries are not replay inputs.
- Save engine and schema versions. Explain compatibility limits rather than claiming replay works across arbitrary future versions.

### World and resources

Generate connected, traversable terrain with useful variation. Validate spawn locations and access to initial necessities. Include finite resource stocks, seasonal or periodic regeneration, carrying capacity, inventories and construction costs.

Every transfer must debit its source and credit its destination atomically. Every resource creation or destruction must have a recorded mechanism: harvest, regeneration, consumption, construction or intervention. Inventories cannot become negative. Unreachable targets trigger replanning, not infinite walking.

Begin with food, wood, shelter capacity and currency. Add water as a separate carried resource only when its gameplay justifies the extra complexity. Terrain water can initially affect movement and fertility.

### Agent model

Each agent has a stable ID, generated name, age, position, health, hunger, energy, safety and social needs; a small trait vector; skills; inventory; home/work references; bounded relationships; bounded memories; a goal; and an action state.

Useful traits include sociability, diligence, risk tolerance, generosity and ambition. Traits modify choices; they must not determine a fixed life script. Keep state inspectable and all numeric ranges documented.

Implement a utility-based decision system first:

1. Perceive nearby resources, known opportunities and relevant relationships.
2. Enumerate actions whose preconditions hold.
3. Score urgency, expected benefit, personality fit, effort, travel cost and risk.
4. Choose with seeded variation and stable tie-breaking.
5. Execute a multi-tick action with reservations and explicit completion effects.
6. Reconsider on completion, failure, danger or a scheduled decision interval.

Use commitment/hysteresis so agents do not switch goals every tick. Emergency needs may interrupt. Decision evaluation should be staggered across agents. Start with utility selection and short action sequences; add a planner only when concrete scenarios require it.

Initial actions: move, gather, carry, eat, rest, trade, socialize and contribute to construction. Later: take employment, operate a business, migrate, vote, enforce a rule, negotiate or inherit property.

Expose a concise reason derived from the actual selected action and score inputs, such as “Buying food: hunger is high and nearby gathering is exhausted.” This is a simulation explanation, not a fabricated internal monologue.

### Memory and relationships

Store compact structured experiences: tick, event type, participants, location, outcome, salience and associated event IDs. Bound memory size, decay low-value entries, and preserve a few consequential experiences. Do not accumulate unlimited conversation transcripts.

Relationships are sparse edges with trust, familiarity and affinity. Cooperation, fulfilled trades, scarcity and disputes update them through explicit rules. Agents should have limited knowledge: personal experience and communicated information, not automatic access to the whole world.

### Economy and society

Make production, consumption, scarcity, transport and ownership real before adding financial complexity. Initial trade requires co-location or reachable meeting locations, compatible offers, inventory checks and an atomic settlement. Use bounded reservation prices driven by need, stock and observed transactions. Record actual transaction prices; never display invented market activity.

Later, specialization should follow skill, demand and profitability. Businesses need owners, inventories, expenses, income and failure conditions. New money requires an explicit source; trade alone conserves currency. Taxes and inheritance are transfers, not unexplained balance changes.

Communities can arise from proximity, repeated interaction and shared interests. Later institutions must have members, resources, rules and legitimacy. Elections, alliances, dissent and collapse must follow those states and mechanisms. Begin with one understandable governance model before adding alternatives.

This is an experimental fictional society, not a validated scientific model of human behavior.

### Emergence and storytelling

Script mechanisms, not outcomes. Do not include rules such as “start a rebellion on day 20” or “make agent 7 wealthy.” Environmental scenario presets may set starting conditions, but must not guarantee a story outcome.

A chronicle summarizes recorded facts: a business opened, a household moved, food reserves fell, a coalition formed. Attach involved entity IDs and causal evidence where available. Say “followed” rather than “caused” when evidence only supports sequence. Never let a narration system create state changes by claiming they happened.

The simulation need not guarantee dramatic events in every run. Ordinary stability should be possible, and failures should be explainable.

## 4. Practical architecture

Preferred starting stack: TypeScript, Vite, React for menus and panels, PixiJS for the world canvas, a Web Worker for simulation, and IndexedDB for local saves. Use a lightweight UI store only if useful. Use Vitest for headless logic checks and Playwright for essential browser flows. Choose compatible stable package versions during implementation and commit the lockfile. Reuse a suitable existing stack instead of rewriting it for conformity.

Keep the simulation free of React, DOM, rendering and network dependencies. Avoid microservices, Kubernetes, a mandatory database server, vector infrastructure or an elaborate custom engine.

Suggested layout:

```text
src/
  simulation/    # world state, systems, actions, RNG, invariants
  worker/        # tick loop, commands, snapshots, acknowledgements
  rendering/     # map, entities, camera, effects, picking
  ui/            # HUD, inspector, chronicle, menus, accessibility
  persistence/   # schemas, migrations, save/load, import/export
  content/       # traits, resources, balance values, name lists
  ai/            # optional local model adapter, disabled by default
tests/           # headless scenarios and essential browser flows
docs/            # architecture, simulation rules, limitations
```

Use plain typed data and focused systems; adopt a full ECS only if scale or complexity warrants it. Define IDs and units centrally. Keep balancing parameters in configuration rather than scattered constants.

Worker protocol:

- UI → worker: start/load world, pause, set speed, step, enqueue command, request snapshot or inspector data.
- Worker → UI: ready, command acknowledgement/rejection, render snapshot/delta, selected-agent details, domain events, metrics and recoverable errors.
- Tag messages with world/session identity and monotonically increasing sequence numbers; ignore stale messages after reset or load.
- Send compact render updates at a bounded rate. Interpolate positions visually without changing authoritative state. Avoid cloning the entire world on every frame.

Persist coherent tick-boundary snapshots including RNG state, pending actions, reservations, queued commands, IDs and relevant history. Save atomically and retain a previous valid save. Add manual save/load, autosave status and portable JSON export/import. Validate imported schema, sizes and values before replacing a world; keep the current world intact on failure.

“Persistent” initially means resumable local state. A closed tab does not keep simulating. Pause or clearly disclose throttling when hidden. Any future offline catch-up must be bounded, explicit and based on actual simulation, not invented events.

## 5. Premium game UI and art direction

The world should occupy roughly 75–85% of the main desktop view. Build a coherent game composition:

- **Top HUD:** world name, seed access, in-world date, population and essential resource signals.
- **Time controls:** prominent pause/play, speed and single-step.
- **World canvas:** textured terrain, readable silhouettes, paths, construction stages, subtle shadows and restrained ambient effects.
- **Context inspector:** inhabitant portrait/marker, needs, traits, possessions, relationships, action reason and recent history; equivalent views for buildings and communities.
- **Chronicle:** compact, filterable events with click-to-focus behavior.
- **Creator tools:** terrain/resource interventions and agent spawning with clear previews and cancellation.
- **Optional overlays:** resources, ownership, movement, relationships and settlement boundaries. Keep overlays off by default.

Use a restrained charcoal/slate interface, warm ivory text, muted natural terrain colors and one strong accent. Establish typography, spacing, iconography, panel surfaces and interaction states as a small design system. Favor crisp original procedural sprites or appropriately licensed assets. No emoji inhabitants, stock admin templates, giant metric cards or decorative charts that obscure the world.

Show motion that communicates behavior: carrying goods, harvesting, building, resting and exchanging resources. Effects must follow actual events. Add selection rings, hover feedback, smooth camera movement and legible status cues. Avoid visual noise and constant notification spam.

Support mouse pan/zoom, keyboard camera movement, Escape to dismiss/cancel, and a discoverable pause shortcut. Do not intercept typing in inputs. Provide keyboard-accessible controls and agent lists, meaningful focus states, reduced motion, sufficient contrast and cues beyond color. Handle resized windows and high-DPI displays. Prioritize desktop playability; on small screens use collapsible panels rather than squeezing the entire desktop layout.

Optional ambient sound must start only after user interaction and have mute/volume controls. Do not block the first playable release on audio or bespoke illustration.

## 6. Zero mandatory cost and optional AI

The complete base game must work with network access disabled after dependencies/assets are installed. Bundle required assets locally. Do not require sign-in, a payment method, remote fonts, cloud storage, paid APIs or free-tier services that can expire.

Zero mandatory cost means no required service charges on the user's existing computer; it does not promise free hardware, electricity or coding-assistant access. Public hosting and remote always-on simulation are optional separate deployment choices.

Agents are intelligent through simulation rules and utility decisions. A language model is optional enrichment, never the core tick loop. If added later, support a user-configured local model endpoint and retain a deterministic template fallback. Local models may require substantial memory and are not assumed available.

Possible model uses: paraphrasing an evidence-backed chronicle, proposing dialogue or suggesting a bounded high-level intention. Require structured output, allowed action types, schema validation, precondition checks, timeouts, concurrency limits and caching. Treat generated text as untrusted data. Models cannot directly modify inventories, execute code or invent historical facts.

No model call per inhabitant per tick. Disable optional AI by default. Failure or absence must not slow or break simulation. For replay, record any accepted AI-derived command at its applied tick; do not attempt to reproduce a model response from a seed.

## 7. Implementation phases and gates

Complete and verify each phase before starting the next. Start by shipping Phases 0–2 as the first playable milestone. Continue later phases in order as the working session permits; at a session boundary leave exact continuation instructions rather than pretending the whole vision is finished.

### Phase 0 — Runnable foundation

Create the project, typed simulation boundaries, worker communication, seeded terrain, world renderer and camera. Add a small coherent HUD immediately.

**Acceptance:** documented install/start commands work; a seed produces the same terrain; a valid world renders; pan/zoom and resize work; no fatal console errors; the headless core has no DOM dependency.

### Phase 1 — Living survival loop

Add 50 agents, utility decisions, pathfinding, finite resources, hunger, energy, gathering, eating, resting and construction contributions. Include target reservations and failure recovery. Implement the inspector and event feed alongside these systems.

**Acceptance:** agents visibly perform multiple activities; needs and traits influence decisions; blocked paths recover; construction consumes materials; controlled shortages alter behavior; selected-agent explanations reflect actual decisions; a reference world runs 10,000 ticks without a crash or invalid state.

### Phase 2 — Playable local sandbox

Add trade, basic relationships/memory, creator interventions, time controls, save/load/import/export and polished interaction states. Tune the reference world to sustain a viable population without repeated player rescue, while allowing intentionally harsh scenarios to fail.

**Acceptance:** a user can create, observe, inspect, intervene, save and resume a world; trades settle atomically; interventions enter the command log; pause freezes authoritative time; reload preserves the next deterministic outcomes; malformed imports cannot destroy the active world; the core works offline with optional AI absent.

### Phase 3 — Economy and communities

Add specialization, households, ownership, workplaces, businesses, migration and community formation. Extend inspectors and overlays only as those systems become real.

**Acceptance:** controlled demand changes affect production or transaction prices; viable and failed businesses arise from recorded income/expenses; inventories and money reconcile; community membership has inspectable rules; at least one observed multi-system outcome can be traced through real events without identity-specific scripting.

### Phase 4 — Institutions and generations

Add one governance model, leadership selection, taxes/public goods, legitimacy and disputes. Then add aging, reproduction, households, inheritance and population limits. Introduce diplomacy or conflict only after resource and institutional consequences work.

**Acceptance:** leadership selection follows documented rules; public spending uses actual collected resources; loss of support changes institutional behavior; births/deaths update references safely; inheritance conserves transferred assets; no orphaned ownership or unbounded population/memory growth.

### Phase 5 — Depth, optional language and scale

Add optional local-model enrichment, richer chronicle browsing, experiment presets and larger populations. Profile before optimizing. Grow toward 200–500 inhabitants only if measured performance supports it.

**Acceptance:** model-disabled and model-failure runs remain playable; summaries link to real events; recorded accepted intentions replay correctly; scalability claims include machine/browser details, world size, duration and measured results; larger populations preserve invariants.

## 8. Verification and performance

Use meaningful tests, not snapshots that merely mirror implementation:

- Determinism: same seed and command schedule yield matching state hashes.
- Save continuity: N ticks → save/load → M ticks matches an uninterrupted N+M run, including active actions and RNG state.
- Conservation: transfers/trades preserve totals; consumption and production reconcile against explicit sources/sinks.
- Agent behavior: urgent hunger beats optional socializing; inaccessible food triggers replanning; personality changes choices in controlled cases.
- Command safety: invalid actions are rejected; duplicate or stale commands do not apply twice.
- Persistence: truncated, unsupported or oversized imports fail gracefully and preserve the current world.
- Browser flow: create → inspect → pause/step → intervene → save → reload succeeds.

Run a small fixed seed suite and report distributions or failures honestly. Do not cherry-pick a dramatic seed as proof of universal emergence. Include at least one controlled intervention comparison with the same initial seed, documenting the changed inputs and measured consequences.

Initial performance targets, to measure rather than assume: smooth camera movement near 60 FPS on the documented reference machine with 50 agents; simulation tick p95 under 20 ms at baseline; no unbounded history or relationship growth during a 30-minute soak. Record missed targets and bottlenecks. Keep simulation and render timings separate.

Use spatial indexing, cached paths with invalidation, staggered decisions, bounded logs and render culling when measurements justify them. If requested acceleration cannot be sustained, show achieved speed rather than silently skipping logic or freezing the UI.

Inspect the actual game at desktop and narrow viewport sizes. Verify loading, empty, selected, paused, failed-save and invalid-import states. Never claim browser or performance checks were run if the environment did not support them.

## 9. Working instructions for the coding agent

1. Inspect the repository, instructions and installed tools. State the next playable milestone and a few concrete assumptions, then implement it.
2. Ask only for genuinely blocking information. Choose sensible reversible defaults for routine architecture, styling and balancing decisions.
3. Keep a runnable vertical slice. Build simulation, visual feedback and inspection together; do not finish a huge invisible engine before making it playable.
4. Prefer simple modules and explicit data contracts. Add dependencies only for a clear benefit. Do not replace working systems unnecessarily.
5. Preserve user changes, avoid destructive repository operations, and do not publish or provision services without authorization.
6. Do not ship fake buttons, generated metric placeholders or decorative NPC movement as completed mechanics. Hide deferred controls or label them unavailable.
7. After each phase, run its relevant checks, fix failures and update concise progress notes. If tools are unavailable, document the unverified check and provide a reproducible command.
8. Maintain a README with setup, play controls, save behavior and optional AI setup; a short architecture/rules document; and a progress file listing completed gates, known issues and next actions.
9. At handoff, report what is playable, how to launch it, checks actually run, material limitations and the next unfinished phase. Never equate the first milestone with completion of the entire vision.

## 10. Definition of success

GENESIS succeeds when the user can open a beautiful world, become interested in an individual, understand a consequential choice, change an environmental condition and discover a plausible response that was not prewritten. Its systems must support both surprising stories and quiet, sustainable lives.

Begin now with the smallest polished world that can genuinely live on its own. Build the first playable milestone before expanding the civilization.
