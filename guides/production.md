# Production, farming and stocks

- `df_order` makes manager work orders (needs a MANAGER; run `df_noble action=repair` if orders never validate).
  `df_workshop action=add` queues tasks directly at a workshop, no manager needed.
- Reactions (soap, brewing, lye-based, many crafts) are most reliable as `df_order reaction=...`: hand-built workshop reaction
  jobs can miss reagents that come in containers (e.g. lye in a bucket).
- Prefer native tasks ("construct bed", "make barrel", "brew drink from plant") over "make wooden ..." reactions.
- Farm plots reset to fallow when construction finishes: set crops with `df_crop` after the plot is built.
- Inventory: `df_stocks` reports both total and available counts. `df_status` wood/stone/bars exclude installed building materials and job reservations. Where something is and why nobody uses it: `df_items`.
- Empty-container warnings distinguish an actual lack of containers from a small reserve and account for queued production. Queued items are not yet available.
- Minecarts (`df_minecart`) haul bulk (ore, stone) over long runs. A working line: `track` x1,y1 -> x2,y2 (natural
  floor, straight legs), `stop` at the loading end with `take_from=[pile]`, `stop` at the far end (no take_from: it is
  set to want nothing so the cart unloads there), `link` that stop to the receiving pile with `mode=give`, a
  `condition` per stop (guide is the reliable mode on flat track: e.g. guide east when 25% full, guide back when
  empty), a cart (`df_order job=MakeMinecart`) and `assign`. Each track stop takes one mechanism.
- Farm plots need soil/mud floor underground or any soil surface.
- Crop assignment is rejected until the farm is built. `df_crop` lists light/dark
  incompatibilities. A roof does not turn Light surface soil into Dark underground
  soil; use an actual dark plot for plump helmets.
- `df_upkeep` keeps drink, barrels, spare furniture, goblets, soap and fuel topped up; set its targets once per fort.
- Strange moods: `df_mood` (and `check=true` to see whether the needed items exist).
- `df_pile` for stockpile presets and links, `df_kitchen` for what may be cooked or brewed, `df_auto` for automation plugins.
