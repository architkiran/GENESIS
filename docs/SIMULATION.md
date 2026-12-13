# Implemented simulation rules

## Clock and world

The world is a deterministic 96×96 island. Ten ticks per real second is normal speed; 2,400 ticks make an in-world day. Two initial communities and fifty adult inhabitants are seeded. Land generation provides walkable settlement plots and connections. Forests and grass contain finite wild resources; the terrain itself does not evolve continuously.

## Individual decisions

Agents use utility scores based on hunger, energy, social needs, carried supplies, construction demand and traits. They commit to multi-tick tasks, with urgent hunger interrupting optional activities. Nearby targets use bounded breadth-first paths and gather reservations. Invalid next steps abandon the path and allow replanning. Inhabitants carry up to fourteen combined food/wood, with independent coins. Actions include gathering food/wood, eating, resting, trading, socializing, building and exploring.

Diligence, ambition, generosity and sociability influence implemented choices. Risk tolerance and age are recorded for future systems; they do not yet introduce a full danger/lifecycle model. There is no general-purpose language model inside an inhabitant.

## Accounting and outcomes

Harvesting moves resources from tiles to inventories. Eating destroys one food and reduces hunger. Construction consumes carried wood and advances a real project. Trade moves food and coins atomically between nearby inhabitants at a bounded price driven by hunger, stock and generosity. Coins are conserved; new settlers arrive without money. Regeneration and creator interventions are explicit resource sources/sinks and reconcile against a ledger.

Completed homes shelter four inhabitants. Housing shortfalls trigger new projects. Market, granary and workshop buildings are landmarks in this release: they do not yet operate independent firms or common storage. Jobs in the inspector reflect recent work rather than formal employment contracts.

Social encounters and trades build sparse trust relationships. Important events create bounded memories. Each in-world day, communities select a representative from trust-weighted support. Communities are initialized, not yet formed or split dynamically. Representation is not a complete government/tax/public-goods system.

If unmet needs reduce health to zero, the agent dies and possessions remain in its estate. Inheritance, reproduction and aging across generations are not implemented. Living populations are capped at 200 records including estates. History is bounded to 240 samples, events to 180, memories to 16 per agent and relationships to 12.

## Interventions

- **Abundance:** fills nearby eligible land food stocks toward 18 units per tile in a 9×9 square.
- **Plant:** establishes forest and wood stocks toward 24 units per eligible tile in a 9×9 square.
- **Drought:** removes 85% of wild food in a 17×17 square and pauses regeneration island-wide for at least 1,800 ticks.
- **New settler:** adds one autonomous inhabitant on land without creating money or supplies.

Commands are validated and deduplicated, applied at tick boundaries, and recorded with the actual application tick. A world retains at most 5,000 interventions. Creator effects are explicit actions, not random scripted narrative.

## Reproducibility and limitations

Identical supported engine version, seed and tick-stamped commands reproduce state. Saves include RNG and active actions; the outer save envelope also includes queued commands. JSON imports validate dimensions, IDs, ranges, references, paths, collection sizes and ledger reconciliation before replacing active state.

The model is a fictional experiment. It does not claim social-scientific accuracy, complete economic realism, sophisticated human cognition or deep political institutions. Optional language enrichment, full businesses, migration, institutions and generations remain extension work.
