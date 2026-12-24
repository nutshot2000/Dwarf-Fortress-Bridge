# What a good fort needs

This is a list of goals, not a blueprint. Where things go, the shapes, the theme and the look are your decisions, so
make a fort nobody has seen before. Work through the stages in order; stages can overlap. `df_problems` names the
first goal still missing as `next_goal`.

In the examples `..` stands for a number you choose. Never copy coordinates from a guide.

## Before you dig: decide the design

- Look at the land: `df_look` around the wagon. Note water, trees, slopes and flat ground.
- Check for an aquifer: `df_cmd command=aquifer args=["list"]`. If there is one, read `df_help topic=water` first.
- Decide what each level is for, how dwarves get between levels, where the entrance is and how it closes.
- Leave room to grow. A fort of 7 can be 50 or more within two years.
- Tell the player the plan. Record it with `df_journal action=write` if the fort has a journal.

## What makes a design work

- Short trips. Put things that feed each other close together: farm, still, kitchen, food store and dining hall;
  wood, carpenter and furniture store; ore, fuel and smelter. `df_paths` measures the walks.
- Main routes at least 3 wide, and more than one staircase once the fort spreads out.
- Every room opens onto a corridor. Two floors that meet only at a corner are not a proper way through.
- Nothing in or in front of a doorway. Never wall in the builder.
- Stockpiles beside the workshop that uses them, not on stairs or in corridors.
- Farm plots need soil. Rooms cut in stone can be smoothed and engraved, which makes dwarves happier.
- Bedrooms away from noisy workshops, and private: one door, walls all round.
- Keep solid rock between rooms and water.
- Make it beautiful: symmetry or a theme, a grand hall, statues, smoothed and engraved stone.

## Stage 1: a way down and basic work (first weeks)

- Cut some trees: `df_dig kind=chop x1=.. y1=.. x2=.. y2=.. z=..`
- Stairs down into the ground: `df_dig kind=updown_stair x1=.. y1=.. x2=.. y2=.. z=.. levels=4`
- Rooms: `df_dig kind=dig x1=.. y1=.. x2=.. y2=.. z=..`
- Stores: `df_stockpile type=f x=.. y=.. z=.. w=.. h=..` for food; also `w` wood, `s` stone, `u` furniture.
- Workshops: `df_build key=wc x=.. y=.. z=..` carpenter, `df_build key=wm x=.. y=.. z=..` stoneworker.
- A manager, or no work order ever runs: `df_noble action=list`, then
  `df_noble action=appoint position=MANAGER unit_id=..`. Also appoint a BROKER and a BOOKKEEPER.
- Grazing animals need grass: `df_zone type=n x=.. y=.. z=.. w=.. h=..`, then `df_animals action=pasture zone_id=.. unit_ids=[..]`

Done when: the stores, both workshops and the manager are in place and the wagon's goods are being carried inside.

## Stage 2: food and drink that never run out (first season)

- Still and kitchen: `df_build key=wl x=.. y=.. z=..` and `df_build key=wz x=.. y=.. z=..`
- Farm plots underground on soil: `df_build key=p x=.. y=.. z=.. w=5 h=5`. When built:
  `df_crop action=list`, then `df_crop action=set plot_id=.. plant="plump helmet"`. Plots grow nothing until you do this.
- Brew: `df_order reaction=BREW_DRINK_FROM_PLANT amount=5`. It needs empty barrels: `df_order job=MakeBarrel amount=5`.
- Don't cook the plants you need for brewing and seeds.
- Let upkeep hold the stock: `df_upkeep action=set targets={"drink_per_dwarf":10}`, and wait with `upkeep=true`.

Done when: at least 10 drinks and 10 food per dwarf, and a crop set on every plot.

## Stage 3: somewhere to live (by the first winter)

- Furniture: `df_order job=ConstructBed amount=7`, `df_order job=ConstructTable amount=4`,
  `df_order job=ConstructThrone amount=4` (chairs), `df_order job=ConstructDoor amount=7`.
- A bed for every adult. A dormitory is quick: beds in one room, then `df_zone type=D x=.. y=.. z=.. w=.. h=..`.
  Private bedrooms make happier dwarves: see `df_help topic=rooms`. `df_rooms action=bedroom_wing` builds a plain
  standard wing if you don't want to design your own.
- A dining hall: tables with a chair beside each, then `df_zone type=h x=.. y=.. z=.. w=.. h=..`.
- A meeting place; a tavern is best: `df_zone type=m x=.. y=.. z=.. w=.. h=.. location=tavern`.

Done when: every adult has a bed, and there is a dining hall and a meeting place.

## Stage 4: trade and safety (before the end of year 1)

- Trade depot: `df_build key=D x=.. y=.. z=..`. Wagons need a path 3 wide from the map edge. A caravan from
  home comes in autumn. Make light, valuable goods to sell: `df_help topic=trade`.
- An entrance you can close: a raising drawbridge with a lever inside. Roof over every stair top; invaders climb.
- A safe area: `df_burrow action=create burrow=Inside`, then `df_burrow action=add_rect burrow=Inside x1=.. y1=.. x2=.. y2=.. z=..`
  for the inside of the fort.
- Soldiers: `df_noble action=appoint position=MILITIA_COMMANDER unit_id=..`, `df_military action=create`,
  then add members, a uniform and training. `df_help topic=defence`.

Done when: the depot stands, the entrance closes with a lever, the burrow covers the inside and a squad exists.
Test the lever once.

## Stage 5: a fort that looks after itself (year 2)

- Hospital with beds, tables, a chest and clean water: `df_zone type=m x=.. y=.. z=.. w=.. h=.. location=hospital`;
  appoint a CHIEF_MEDICAL_DWARF. A well: `df_help topic=water`.
- Temple: `df_zone type=m x=.. y=.. z=.. w=.. h=.. location=temple`. Dwarves who cannot pray grow unhappy.
- An office with a chair and table for the manager: `df_zone type=o x=.. y=.. z=.. w=.. h=..`.
- Coffins ready before they are needed: `df_help topic=people`.
- Metal industry for armour and weapons, cloth and leather for clothes, soap for the hospital.

Done when: hospital, temple, office and spare coffins exist, and `df_problems` shows nothing "high".

## Stage 6: a fort worth remembering (year 2 onwards)

Pick what suits your design: library, guildhalls, a great engraved hall, a museum of artifacts on pedestals, noble
rooms, waterfalls, a fortified gate, deep mining and the caverns (seal them until your soldiers are armoured).
Watch stress in `df_status`: a happy fort is the real measure of a good one.

## Habits that save forts

- Use the furniture and stock you have before making more.
- Repair small problems the day you see them; they grow.
- One big project at a time. Too many digging and building orders at once and none get finished.
- When a plan fails twice, change the plan.
