# Architecture

Classic scripts that share one namespace, `G`, so the game runs from a file, a local server or GitHub Pages with no build step.

```
data  →  systems (rules, change G.S)  →  scenes (draw G.S)  →  ui (buttons call systems)
```

- **One state object, `G.S`.** It is exactly what gets saved.
- **Money** only moves through `G.earn` and `G.spend`, which is why the daily reports add up.
- **Time:** `G.sys.time.advance(minutes)` steps crops and cooking, then runs staff and shop sales on each hour. `endDay` handles bills, interest, weather, events and orders.
- **Scenes:** `scenes/world.js` draws the property and depth-sorts everything that overlaps on screen; `scenes/house.js` adds the connected rooms to the same map; `scenes/city.js` is the second map.
- **Art:** a model is a list of boxes, cylinders and foliage in tile units. The same renderer draws furniture (rotatable) and buildings, and caches each as a sprite.
- **UI:** a panel is `{ title, render() }`; any element with `data-a` calls `G.ui.actions[name]`.

## Adding content

Add a row in `js/data/data.js`:

- Crop: `CROPS` and `ITEMS` (plus growth-stage drawing in `art/crops.js`).
- Recipe: `ITEMS` and `RECIPES`.
- Furniture: `FURN` and a model in `art/models.js`.
- Shop: `SHOPS` and a position in `scenes/city.js`.

## Saves

The key is `mde.save.v1`. `layout` marks the map version; older saves are moved onto the current map by `G.migrate`. Loading merges a save over a fresh state, so new fields get defaults. Objects whose keys can be removed (inventory, plots, obstacles) are listed in `DICTS` in `core.js` and are replaced, not merged.
