# Defence

- `df_military`: squads, uniforms (re-equips automatically), `equip` for empty slots, station, kill, cancel. `df_squad_status` shows gear worn vs assigned.
- Kill orders work on wild creatures (troglodytes, keas, feral pets) even before they count as hostile; send a squad
  at once when one attacks a dwarf. Members of a civilization that are not hostile (a werebeast in human form, a
  visitor) are ignored: station the squad nearby instead.
- Siege or undead attack with a weak military: `df_burrow alert_on burrow=Inside` (create the burrow over the
  underground fort first), wait until no citizen is on the surface, then `df_levers action=lock` the entrance door or
  hatch. Unlock and `alert_off clear_units=true` once `df_threats` shows the attackers gone (without clear_units the
  dwarves stay confined to their burrows and jobs elsewhere silently wait). A lock did NOT hold reliably while tavern
  visitors were coming and going (it was found unlocked twice and the undead walked in, and a locked cavern hatch was
  later found unlocked too; the bridge never clears locks): re-check locks with
  `df_levers` and prefer a real barrier for sieges: a raising drawbridge (`df_build key=ga/gw/gd/gx`) in the entrance,
  linked to a lever inside (`df_levers link`, 2 mechanisms; the lever itself needs 1); `df_levers pull` raises it into
  a wall nothing can open. Hatches over a cavern shaft go on a lever the same way, so no lock has to hold.
  A raised bridge is not a seal if the shaft behind it is open to the sky: invaders (undead too) CLIMB walls in v50,
  walk the wall tops one level up and drop in. Roof every stair top and enclosure (`Cf` on the open tiles one level
  above; builders need a way up, e.g. a temporary ramp `Cr` against the wall, removed afterwards) and look for any
  indoor tile with open sky above (`df_look` warns about sky holes). One open shaft cost a fort 24 dwarves.
  Cage traps (`Tc`, 1 mechanism) on every tile next to the gate catch what gets that far; each also needs an empty
  cage (carpenter) loaded into it after it is built, or it catches nothing. Keep traps off the wagon path to the depot.
  A light militia loses to an undead horde; miners with picks did better than the squad. Build armour first. While hostiles are already on the map,
  `df_wait` stops only for one newly within 40 tiles of a dwarf.
- `df_schedule` (monthly orders, patrol routes, alert switch: alert ready when attacked), `df_levers` (link/pull/lock),
  `df_burrow alert_on burrow=...` keeps civilians inside; `alert_off` afterwards.
