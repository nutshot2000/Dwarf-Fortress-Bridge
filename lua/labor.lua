-- Labors and work details. DF only applies work details when its screen is used,
-- so membership changes also set the unit's labors directly (as DFHack autofish does).
if not need_map() then return end
local details = df.global.plotinfo.labor_info.work_details
local action = ARGS.action or 'list'

local function find_detail(name)
  name = (name or ''):lower()
  for _, w in ipairs(details) do if w.name:lower() == name then return w end end
end
local function labors_of(w)
  local t = {}
  for i, name in ipairs(df.unit_labor) do
    if name ~= 'NONE' and w.allowed_labors[i] then table.insert(t, name) end
  end
  return t
end
local function unit_labors(u)
  local t = {}
  for i, name in ipairs(df.unit_labor) do
    if name ~= 'NONE' and u.status.labors[i] then table.insert(t, name) end
  end
  return t
end
local function in_detail(w, id)
  for k, v in ipairs(w.assigned_units) do if v == id then return k end end
end

if action == 'list' then
  local out = {}
  for _, w in ipairs(details) do
    local names = {}
    for _, id in ipairs(w.assigned_units) do
      local u = df.unit.find(id)
      if u then table.insert(names, ('%d %s'):format(id, unit_name(u))) end
    end
    table.insert(out, {name = w.name, mode = df.work_detail_mode[w.flags.mode], labors = labors_of(w), units = names})
  end
  -- Most adults share ~60 of the same labors: name those once, then only what sets each dwarf apart.
  local units, adults, count, common, common_names = {}, {}, {}, {}, {}
  for _, u in ipairs(citizens()) do
    if not dfhack.units.isBaby(u) and not dfhack.units.isChild(u) then
      local set = {}
      for _, n in ipairs(unit_labors(u)) do
        if not n:find('^UNUSED') then set[n] = true count[n] = (count[n] or 0) + 1 end
      end
      adults[#adults + 1] = {u = u, set = set}
    end
  end
  for n, c in pairs(count) do if c * 2 > #adults then common[n] = true common_names[#common_names + 1] = n end end
  table.sort(common_names)
  for _, a in ipairs(adults) do
    local also, off = {}, {}
    for n in pairs(a.set) do if not common[n] then also[#also + 1] = n end end
    for n in pairs(common) do if not a.set[n] then off[#off + 1] = n end end
    table.sort(also) table.sort(off)
    units[#units + 1] = {id = a.u.id, name = unit_name(a.u), also = also, off = off}
  end
  emit({work_details = out, most_adults_do = common_names, units = units,
    note = 'Each adult does everything in most_adults_do, plus "also", except "off". Children only haul and clean.'}) return
end

-- Labors switched off one by one, per unit. The game turns them all back on whenever a work detail is applied
-- (migrants arriving is enough), and miners told not to farm went back to farming: df_wait calls reapply.
local KEY = 'df-bridge/labors-off'
if action == 'reapply' then
  local off, n, who = dfhack.persistent.getSiteData(KEY, {}) or {}, 0, {}
  for id, names in pairs(off) do
    local w = df.unit.find(tonumber(id))
    if w and not dfhack.units.isDead(w) then
      local hit = false
      for name in pairs(names) do
        if df.unit_labor[name] and w.status.labors[df.unit_labor[name]] then w.status.labors[df.unit_labor[name]] = false n = n + 1 hit = true end
      end
      if hit then who[#who + 1] = unit_name(w) end
    end
  end
  emit({reset = n, units = who}) return
end

local u = df.unit.find(ARGS.unit_id or -1)
if not u then emit({error = 'No unit ' .. tostring(ARGS.unit_id)}) return end

if action == 'enable' or action == 'disable' then
  local on = action == 'enable'
  local done = {}
  for _, name in ipairs(ARGS.labors or {}) do
    local idx = df.unit_labor[name:upper()]
    if not idx then emit({error = 'Unknown labor ' .. name}) return end
    u.status.labors[idx] = on
    table.insert(done, name:upper())
  end
  local off = dfhack.persistent.getSiteData(KEY, {}) or {}
  local mine = off[tostring(u.id)] or {}
  for _, name in ipairs(done) do mine[name] = (not on) or nil end
  off[tostring(u.id)] = next(mine) and mine or nil
  dfhack.persistent.saveSiteData(KEY, off)
  -- The full list is ~80 names; action=list shows it when needed.
  emit({ok = true, unit = unit_name(u), [action .. 'd'] = done, labor_count = #unit_labors(u)}) return
end

if action == 'detail_add' or action == 'detail_remove' then
  local w = find_detail(ARGS.detail)
  if not w then emit({error = 'No work detail "' .. tostring(ARGS.detail) .. '"'}) return end
  local add = action == 'detail_add'
  local k = in_detail(w, u.id)
  if add and not k then w.assigned_units:insert('#', u.id) end
  if not add and k then w.assigned_units:erase(k) end
  for i, name in ipairs(df.unit_labor) do
    if name ~= 'NONE' and w.allowed_labors[i] then u.status.labors[i] = add end
  end
  emit({ok = true, unit = unit_name(u), detail = w.name, member = add, labors = unit_labors(u)}) return
end

emit({error = 'Unknown action ' .. action})
