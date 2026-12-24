# Private rooms: protect, check, repair

## Protect the layout before digging

Private rooms must have a layout before excavation. `df_rooms bedroom_wing` saves
its interiors, enclosing walls and doorways automatically. For manual layouts,
call `df_room_plan action=protect z=... rooms=[{x,y,w,h,door_x,door_y}]` first.
Existing bedroom zones are also protected automatically. Destructive `df_dig`
and dig blueprints that cross these boundaries (or alter existing bedroom floors)
are rejected atomically before designation; interior excavation is allowed.
`allow_room_changes=true` is only for deliberate remodelling. Raw Lua/console/manual
game actions bypass these bridge guards. Never use them to work around a layout error.
`df_room_plan` and `df_rooms audit` name damaged rooms and missing walls. Furnish and
zone phases refuse open rooms. Restore missing walls before assigning private bedrooms.

## Access before enclosure

A room can be enclosed while its builder is trapped outside it. Preserve a service passage around bedroom wings and inspect workers before closing the last wall. After construction, run df_problems and df_rooms audit: citizen_access identifies citizens disconnected from the majority walking group. Watched waits pause if a citizen newly loses that connection; existing warnings remain in wait output. Reopen a safe corridor or remove a constructed wall using ordinary deconstruction, without opening private rooms unnecessarily. Verify the citizen can reach the main stairs and actually leaves. Native walking connectivity is a warning aid: it does not account for every locked-door, burrow, injury or movement restriction, and equal-sized disconnected groups have no majority verdict.

## Repair and tidy a damaged bedroom

1. `df_room_plan action=status detail=true` gives room IDs, full missing-wall lists,
   pending walls, door completion and unsuitable interior tiles. `enclosed=true`
   means dry floor plus completed perimeter walls and door, not merely queued jobs.
2. Inspect the room and corridor with `df_look`. Run
   `df_room_plan action=repair id="zone-141"` (substitute the actual ID).
   This is a preview by default. If the entrance was destroyed, supply `door_x`
   and `door_y` at its original connection to the corridor. Never guess an opening
   through a neighbouring bedroom, block a corridor, or convert stairs into walls.
3. Repeat with `dry_run=false` to queue ordinary wall construction. The helper
   leaves the doorway open, preserves furniture, and skips already pending walls.
   It refuses unsuitable interiors and blocked footprints before queueing anything.
4. Wait for dwarves to build. Check `df_jobs action=suspended` after cancellations;
   resolve the reported obstruction before resuming that specific job. When walls
   finish, repeat repair to add a deferred door (doors need an adjacent wall).
   Repeating repair does not duplicate existing wall or door plans.
5. Recheck status until `enclosed=true`, then inspect a `df_screenshot` and
   citizen access before calling the repair complete. `df_zone type=b` and the bedroom-wing
   zone phase require completed enclosure. Furnishing permits only the planned
   entrance to remain open so it can place the door. Audit furniture and ownership.
6. `df_room_plan action=tidy id="zone-141"` previews loose boulders/rough gems
   inside that room. `dry_run=false` marks eligible clutter for hauling to an
   existing reachable dump. Wait, then preview again until `items=0`; inspect
   `skipped_items` too. Reservations name their owning jobs/buildings. Do not
   cancel useful plans just to clear their materials. Use a bounded `df_dump`
   separately for corridor/doorway clutter. Furniture and personal possessions
   are excluded. Reclaim dumped stone with `df_dump action=unforbid` as needed.

If a room overlaps a shaft or essential route, relocate it instead of forcing
repair. Protect a safe replacement footprint, finish its walls/door/furniture,
record the old zone's owner, remove only the old bedroom zone and unwanted
furniture with `df_remove`, create the replacement with `df_zone type=b`, then
restore the owner using `df_rooms assign`. Never remove the stair shaft. Forget
any obsolete saved plan only after inspecting it; ordinary zone removal does not
remove saved plans. `df_rooms audit` checks overlap, furniture and ownership.
