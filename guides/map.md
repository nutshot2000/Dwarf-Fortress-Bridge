# Reading the map

- Map tiles: x east, y south, z UP (higher z = closer to the sky). Underground is lower z.
- `df_look` glyphs: `?` unrevealed, `A` exposed aquifer tile (water hazard), `#` stone wall, `%` soil wall, `*` ore/gem vein, `.` floor, `,` grass, ` ` open air,
  `^` ramp, `v` ramp top, `< > X` stairs up/down/both, `T` tree, `o` boulder, `~` deep water, `1-3` shallow water, `!` magma,
  lowercase `d h u j i r` = pending dig designation, `@` citizen, `E` hostile, `a` other creature,
  `W` workshop, `S` stockpile, `P` farm plot, `B` bed, `D` door, `K` table, `C` chair/box/cabinet, `c` unfinished building.
- Workshops are 3x3 and placed by their CENTRE tile; farm plots, stockpiles and zones take a top-left corner + size.
- Building keys and dig kinds: `df_help topic=keys`.

## Checking your work

If an action fails, do not repeat it unchanged. `df_help topic=triage` gives short
recovery recipes. `df_build dry_run=true` names rejected tiles and item reservations;
`df_designations` verifies actual tree marks and dig orders on an elevation.
The files used for concurrent blueprints are unique to each call.

1. `df_status` → `df_problems` → `df_look` around the area you will change.
2. ONE action.
3. `df_wait upkeep=true` (dwarves only do designated work while time runs), then verify.
4. After construction, excavation or repair finishes, pause and call
   `df_screenshot x=... y=... z=...` for the changed area. Inspect the returned
   image, then `df_problems` and `df_rooms audit`. Do not declare a layout safe
   from a successful placement message or enclosure result alone.

`df_screenshot` captures the actual game window on Windows, returns a PNG image
to the model and saves a local copy. It never advances a paused game or moves
the mouse. Omit coordinates to capture the current view; provide all three to
centre a new view. For a wing wider than the image, take overlapping captures
at both ends. Keep enough surroundings visible to follow the exit to main
stairs. Look for workers behind new walls, blocked/unfinished doors, severed
passages, pits, misplaced furniture and loose clutter. Its text includes room
states and citizen connectivity so image observations can be cross-checked.
Image pixels are not map coordinates: use `df_look` to identify exact tiles.

For weaker models: take one area at a time, name the visible problem, confirm
its tiles and affected citizens with text tools, perform one normal repair,
wait and capture again. If the client/model cannot accept images, use the
included text checks plus `df_look`, `df_problems`, and `df_rooms audit`; do not
claim visual inspection. A minimized or blank capture is an error: restore the
game/windowed mode and retry. Screenshot support is Windows-only for now.

## Waiting

- `df_wait` has a watchdog: it stops early when a hostile appears, real combat involves a citizen or owned tame animal, a citizen dies, a mood starts or a caravan arrives, and says why. Hunting, sparring, and ordinary inebriation do not count as combat. Events on the final poll are checked before the time target; errors also attempt to pause the game.
  React before waiting again: `df_threats` for danger, `df_mood check=true` for moods, `df_trade` for caravans.
