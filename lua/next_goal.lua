-- What the fort still lacks, following the stages of guides/plan.md. It names goals only: where to build and what
-- it looks like stay the overseer's decision. With ARGS.facts (tests) it judges those instead of the live fort.
local GOALS = {
  {1, 'manager', 'Appoint a manager: no work order runs without one (df_noble).'},
  {1, 'food_store', 'A food stockpile, indoors (df_stockpile type=f).'},
  {1, 'carpenter', 'A carpenter\'s workshop (df_build key=wc).'},
  {1, 'stoneworker', 'A stoneworker\'s workshop (df_build key=wm).'},
  {2, 'still', 'A still, so dwarves have drink (df_build key=wl).'},
  {2, 'crops', 'A farm plot with a crop set on it (df_build key=p, then df_crop).'},
  {2, 'kitchen', 'A kitchen (df_build key=wz).'},
  {3, 'beds', 'A bed for every adult.'},
  {3, 'dining', 'A dining hall zone with tables and chairs.'},
  {3, 'meeting', 'A meeting place; a tavern is best (df_zone type=m location=tavern).'},
  {4, 'depot', 'A trade depot, so caravans can trade (df_build key=D).'},
  {4, 'gate', 'An entrance you can close: a drawbridge linked to a lever inside (df_help topic=defence).'},
  {4, 'burrow', 'A burrow covering the inside of the fort, for attacks (df_burrow).'},
  {4, 'squad', 'A squad with soldiers in it (df_help topic=defence).'},
  {5, 'hospital', 'A hospital (df_zone type=m location=hospital).'},
  {5, 'temple', 'A temple (df_zone type=m location=temple).'},
  {5, 'office', 'An office for the manager (df_zone type=o).'},
  {5, 'coffin', 'A spare coffin, before it is needed (df_help topic=people).'},
}
local STAGES = {'a way down and basic work', 'food and drink that never run out', 'somewhere to live', 'trade and safety',
  'a fort that looks after itself'}

local function gather()
  local f, built = {}, function(b) return b:getBuildStage() >= b:getMaxBuildStage() end
  local beds, adults, chairs, tables = 0, 0, 0, 0
  for _, u in ipairs(citizens()) do
    if not dfhack.units.isBaby(u) and not dfhack.units.isChild(u) then adults = adults + 1 end
  end
  local SHOP = {[df.workshop_type.Carpenters] = 'carpenter', [df.workshop_type.Masons] = 'stoneworker',
    [df.workshop_type.Still] = 'still', [df.workshop_type.Kitchen] = 'kitchen'}
  for _, b in ipairs(df.global.world.buildings.all) do
    if df.building_civzonest:is_instance(b) then
      local t = df.civzone_type[b.type]
      if t == 'DiningHall' then f.dining = true elseif t == 'MeetingHall' then f.meeting = true
      elseif t == 'Office' then f.office = true end
    elseif df.building_stockpilest:is_instance(b) then
      if b.settings.flags.food then f.food_store = true end
    elseif built(b) then
      if df.building_workshopst:is_instance(b) then
        if SHOP[b.type] then f[SHOP[b.type]] = true end
      elseif df.building_bedst:is_instance(b) then beds = beds + 1
      elseif df.building_chairst:is_instance(b) then chairs = chairs + 1
      elseif df.building_tablest:is_instance(b) then tables = tables + 1
      elseif df.building_tradedepotst:is_instance(b) then f.depot = true
      elseif df.building_farmplotst:is_instance(b) then
        for s = 0, 3 do if b.plant_id[s] >= 0 then f.crops = true end end
      elseif df.building_coffinst:is_instance(b) then
        if #b.contained_items <= 1 then f.coffin = true end
      elseif df.building_trapst:is_instance(b) and b.trap_type == df.trap_type.Lever then
        for _, m in ipairs(b.linked_mechanisms) do
          local ref = dfhack.items.getGeneralRef(m, df.general_ref_type.BUILDING_HOLDER)
          local t = ref and ref:getBuilding()
          if t and df.building_bridgest:is_instance(t) then f.gate = true end
        end
      end
    end
  end
  f.beds = adults > 0 and beds >= adults
  f.dining = f.dining and chairs > 0 and tables > 0
  f.manager = #dfhack.units.getUnitsByNobleRole('manager') > 0
  f.burrow = #df.global.plotinfo.burrows.list > 0
  local site = dfhack.world.getCurrentSite()
  for _, l in ipairs(site and site.buildings or {}) do
    local t = df.abstract_building_type[l:getType()]
    if t == 'INN_TAVERN' then f.meeting = true elseif t == 'HOSPITAL' then f.hospital = true
    elseif t == 'TEMPLE' then f.temple = true end
  end
  local ent = df.historical_entity.find(df.global.plotinfo.group_id)
  for _, id in ipairs(ent and ent.squads or {}) do
    local s = df.squad.find(id)
    for _, p in ipairs(s and s.positions or {}) do if p.occupant >= 0 then f.squad = true end end
  end
  return f
end

if not ARGS.facts and not need_map() then return end
local facts = ARGS.facts or gather()
local missing = {}
for _, g in ipairs(GOALS) do if not facts[g[2]] then missing[#missing + 1] = g end end
if #missing == 0 then
  emit({stage = '6: a fort worth remembering', goal = 'The basics stand. Pick a project that suits your design (df_help topic=plan, stage 6).', missing = 0})
  return
end
local first, also = missing[1], {}
for i = 2, #missing do if missing[i][1] == first[1] then also[#also + 1] = missing[i][2] end end
emit({stage = first[1] .. ': ' .. STAGES[first[1]], goal = first[3], missing_in_stage = also[1] and also or nil,
  missing = #missing, guide = 'df_help topic=plan'})
