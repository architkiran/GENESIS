# World rendering

GENESIS uses an original Canvas 2D world with no downloaded art, font or rendering assets. A cached terrain canvas provides textured land, shoreline edges, trees and rocks. Buildings and inhabitants are drawn from authoritative simulation entities and sorted by vertical position. The UI receives updates independently from the simulation; interpolation smooths grid movement without changing simulation state.

## Controls

- Drag the map to pan; wheel/trackpad scroll to zoom around the pointer.
- Click an inhabitant to select them. The selection ring, current route and inspector refer to the same agent.
- With the map focused, arrows or W/A/S/D pan, plus/minus zoom, and zero fits the full world.
- The bottom-left zoom buttons are keyboard accessible. Click the percentage to fit the world.
- Food and woodland tools cover a 9×9 tile square. Drought removes food in a 17×17 tile square and pauses island-wide regrowth for 1,800 simulation ticks.
- With a creator tool active, hover to preview its footprint and click traversable terrain to apply. Dragging still pans and does not apply the tool. Escape cancellation belongs to the application shell.
- The application's follow control keeps the selected inhabitant centered. Turn it off to explore independently.

Food and community overlays use real resource stocks and community coordinates. Actions have small visible cues: carrying food/wood, resting, and harvesting/building. No extra decorative inhabitants are rendered. Path strokes between settlement buildings are a visual settlement treatment; actual agent routes come from the simulation's path data.

## Rendering behavior

The renderer observes the available container size and caps backing-store pixel density at 2× to avoid excessive allocations on high-DPI screens. Browser resize updates that backing store. Terrain is refreshed when the seed, dimensions or terrain-type hash changes; incoming snapshots are recognized even when an import preserves the tick number. Food, buildings, inhabitants and overlays update separately. The static terrain draw is shared across frames, and offscreen resource decorations are skipped.

Reduced-motion preferences disable movement interpolation and activity bobbing. The canvas has a descriptive accessible label and keyboard camera controls; the application's inhabitant list provides a non-canvas route to selection. Purely visual procedural texture uses coordinate noise and never consumes the simulation RNG.

The map displays a saved world; it does not advance the simulation. Camera state is local presentation state and does not affect saves, replay or decisions.
