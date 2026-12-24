# People, animals, locations, the dead

- `df_unit` (detail), `df_labor` (labors and work details), `df_noble` (appoint MANAGER, MILITIA_COMMANDER...).
- `df_rooms` assigns bedrooms/offices, builds bedroom wings and audits every room against the wiki's rules. Keep rooms tidy:
  walled, clean rectangles, no overlapping zones (they are worth nothing).
- `df_animals` (pastures, slaughter, training), `df_standing` (standing orders), `df_jobs` (all tasks).
- A tavern that serves drink invites brawls: drunk visitors and dwarves (children too) trade punches for days,
  and newcomers join in. They are fistfights (bruises, no deaths so far); staff the hospital first, keep soldiers
  out of it (attacking a visiting noble is far worse), and ride it out with `df_wait watch=false` in short steps,
  checking deaths with df_threats in between.
- `df_location` staffs hospitals, taverns, temples and libraries. `df_petition` vets petitioners for curses before approving.
- An approved temple petition from a religion is kept by giving that religion its own temple: dig a room,
  `df_zone location=temple`, then `df_location action=dedicate religion=<name>`. Keep one temple on all faiths
  for everyone else (`action=dedicate` with no target lists the fort's religions and their followers).
- A temple or guildhall agreement is met only when the location reaches the tier it asks for (tier 1 = a real
  temple / guildhall, not a shrine or meeting place), and it is abandoned after about a year. A bare zoned room is
  worth ~25 and stays tier 0: raise its value with an artifact or a pedestal of masterwork crafts
  (`df_rooms action=display item_ids=[...]`). A guildhall reached tier 1 at about 2,500. `df_wait` and `df_status`
  repeat DFHack's corner notices; "N petition outstanding" there means such an agreement is still unmet
  (`df_cmd list-agreements` names it and its age).
- When the game announces "The priesthood of X is ready to be recognized", run `df_location action=priesthood
  location_id=<temple>` at once: it presses the button, which satisfies that temple agreement (an unrecognized
  priesthood got the Creed of Pulp agreement abandoned). Add `unit_id=` to appoint a follower of that religion as
  priest; `action=priests` lists the posts.
- After every migrant wave run df_threats: a necromancer can arrive as a citizen. Startled, they raise nearby corpses
  as hostile undead; banish them with `df_justice action=exile` (or keep them far from any corpses and out of the library,
  where they may write a book that makes more necromancers).
- `df_jobs action=suspended` separates construction needing review from plans waiting for items. After interruptions, review the cause and resume specific job IDs only when safe; jobs are never automatically restarted. `df_problems` and `df_wait` flag these candidates.
- Suspended construction lists its own `materials` separately from `other_ground_items`.
  The latter can be reserved by a different unfinished building. Dumping skips those
  reservations. If that other plan is unwanted, preview `df_remove building_id=...`,
  then remove it with `dry_run=false`, dump the released clutter, wait for hauling,
  verify the footprint is clear, and resume the original construction. Never dump
  the original job's own materials. Unchanged warnings are suppressed within one
  server session.
- The dead: build coffins (key `n`) in a crypt and put a 1x1 tomb zone (`df_zone type=T`) on EACH coffin; one tomb
  zone holds one body, and a coffin also covered by a larger tomb zone is never used. Enable HAUL_BODY on a few dwarves. A ghost rests once a memorial slab is engraved for them
  (`df_order` EngraveSlab, after ConstructSlab) and built with `df_build key=~s`. With few dwarves, construction jobs
  can sit untaken for days behind workshop work; `df_jobs` do_now moves them up.
- For distant animal fights, `df_wait animal_fights=report` reports owned-animal
  combat while retaining citizen-combat and new-hostile stops. Default `stop` remains
  safest. This is narrower than disabling the watchdog with `watch=false`.
