// Camera director: moves the player's view to whatever they most likely want to see.
// The game's own follow mode (plotinfo.follow_unit) switches itself off, so following is done here:
// df_wait calls directorStep() on every heartbeat (~0.7 s) and re-centres on the current subject.
//
// What it shows, in order: real fights > a visible hostile > news (arrivals, deaths, births, artifacts,
// masterworks, moods) > in quiet moments a tour of the most interesting activity (lua/scenes.lua),
// every choice weighted by the player's preferences (like/dislike per category, saved per fort).
import fs from "node:fs";
import path from "node:path";
import { lua, luaFile, DF_DIR } from "./dfhack.js";
import { SETTINGS } from "./core.js";

export const CATEGORIES = ["fights", "hostiles", "crafting", "building", "military", "farming", "animals", "social",
  "kids", "visitors", "mood", "diplomacy", "sights", "news"];
const PREFS_FILE = path.join(DF_DIR, "dfhack-config", "df-bridge", "camera.json");

export const camera = {
  mode: "auto",          // auto: director picks; follow: stick to one unit; off: never move the view
  tour: true,            // in quiet moments, show interesting activity instead of standing still
  slowmo: true,          // slow the game down while a real fight is on screen
  followId: null,
  subject: null,         // { kind, cat, id?, label }
  last: { x: -1, y: -1, z: -1 },
  lastSwitch: 0,
  recent: [],            // subjects (unit ids, rooms) the tour showed lately, so it rotates
  recentActs: [],        // activities shown lately: five different dwarves smoothing floors is still one shot five times
  handsOff: 0,           // the player moved the view themselves: leave it alone until this time
  log: [],               // what the camera showed during the current wait
  prefs: loadPrefs(),    // category -> weight (1 = neutral, 2.5 = like, 0.2 = dislike, 0 = never)
};

function loadPrefs() {
  try { return JSON.parse(fs.readFileSync(PREFS_FILE, "utf8")); } catch { return {}; }
}
export function savePrefs() {
  fs.mkdirSync(path.dirname(PREFS_FILE), { recursive: true });
  fs.writeFileSync(PREFS_FILE, JSON.stringify(camera.prefs, null, 1));
}
// Rooms joined the list later: a player who likes nearly everything else would otherwise never see one.
const DEFAULTS = { sights: 1.8 };
const weight = (cat, prefs = camera.prefs) => prefs[cat] ?? DEFAULTS[cat] ?? 1;

// Move the view: glide when the spot is on the same level and near, cut otherwise. The glide runs inside the game,
// a little every frame (a newer move cancels it). dfhack.df_bridge_cam remembers where the camera left the view,
// which is how the scan below can tell that the player has moved it since.
const GLIDE = (x, y, z) => `do
  local cam = dfhack.df_bridge_cam or {} dfhack.df_bridge_cam = cam
  cam.token = (cam.token or 0) + 1
  local token, g = cam.token, df.global
  local function settle() cam.x, cam.y, cam.z, cam.gliding = g.window_x, g.window_y, g.window_z, false end
  local vp = g.gps.main_viewport
  local function aim(c, dim, size) return math.max(0, math.min(size - dim, c - dim // 2)) end
  local tx, ty = aim(${x}, vp.dim_x, g.world.map.x_count), aim(${y}, vp.dim_y, g.world.map.y_count)
  local sx, sy = g.window_x, g.window_y
  local dist = math.max(math.abs(tx - sx), math.abs(ty - sy))
  if g.window_z ~= ${z} or dist > 70 or vp.dim_x >= g.world.map.x_count or vp.dim_y >= g.world.map.y_count then
    dfhack.gui.revealInDwarfmodeMap(xyz2pos(${x}, ${y}, ${z}), true, true)
    settle()
  elseif dist > 0 then
    cam.gliding = true
    local t0, ms = dfhack.getTickCount(), math.max(500, math.min(1600, dist * 45))
    local function step()
      if cam.token ~= token or not dfhack.isMapLoaded() then return end
      local p = math.min(1, (dfhack.getTickCount() - t0) / ms)
      local e = p * p * (3 - 2 * p)
      g.window_x, g.window_y = math.floor(sx + (tx - sx) * e + 0.5), math.floor(sy + (ty - sy) * e + 0.5)
      if p < 1 then dfhack.timeout(1, 'frames', step) else settle() end
    end
    step()
  else settle() end
end`;

// Show the player a spot, optionally with a caption in the game's announcement log.
export async function cameraTo(x, y, z, why, caption) {
  if (camera.mode === "off" || x === undefined || x < 0) return;
  // DF strings are CP437: utf2df keeps names such as Alåth readable
  const cap = caption ? `dfhack.gui.showAnnouncement(dfhack.utf2df(${JSON.stringify(`[${SETTINGS.agentName}] ` + caption)}), COLOR_LIGHTCYAN, false)` : "";
  await lua(`${GLIDE(x, y, z)} ${cap} emit(true)`);
  camera.last = { x, y, z };
  if (why && !camera.log.includes(why)) camera.log.push(why);
}

// Per heartbeat: hostiles, the best new report with a position (scored and categorised), the followed unit.
const SCAN = (since, followId, fresh) => `
  local HURT = {'struck down', 'severed', 'mangled', 'torn', 'shattered', 'killed', 'dead', 'unconscious', 'bleeding', 'falls over'}
  local NEWS = {
    {'caravan from', 'diplomacy'}, {'meets with', 'diplomacy'},
    {'masterpiece', 'crafting'}, {'has created', 'crafting'}, {'mysterious construction', 'mood'}, {'taken by a', 'mood'},
    {'withdraws from society', 'mood'}, {'possessed', 'mood'}, {'given birth', 'kids'}, {'arrived', 'visitors'},
    {'has come', 'hostiles'}, {'thief', 'hostiles'}, {'ambush', 'hostiles'}, {'siege', 'hostiles'},
    {'caravan', 'diplomacy'}, {'merchant', 'diplomacy'}, {'diplomat', 'diplomacy'}, {'liaison', 'diplomacy'},
    {'meets with', 'diplomacy'}, {'treasurer', 'diplomacy'}, {'petition', 'diplomacy'}, {'trade', 'diplomacy'},
    {'found dead', 'news'}, {'has been stolen', 'news'}, {'has been slaughtered', 'news'}, {'struck', 'news'},
    {'is visiting', 'visitors'}}
  local out = {}
  local cam, g = dfhack.df_bridge_cam or {}, df.global
  dfhack.df_bridge_cam = cam
  if not cam.gliding then
    out.player_moved = not ${!!fresh} and cam.x ~= nil and (cam.x ~= g.window_x or cam.y ~= g.window_y or cam.z ~= g.window_z)
    cam.x, cam.y, cam.z = g.window_x, g.window_y, g.window_z
  end
  for _, u in ipairs(df.global.world.units.active) do
    if dfhack.units.isActive(u) and not dfhack.units.isDead(u) and not u.flags1.caged
       and not dfhack.maps.getTileFlags(u.pos).hidden and dfhack.units.isDanger(u) then
      out.hostile = {id = u.id, x = u.pos.x, y = u.pos.y, z = u.pos.z, label = unit_name(u)}
      break
    end
  end
  local r = df.global.world.status.reports
  -- who is fighting right now, from each unit's own combat log (sparring and hunting have separate logs)
  local tick = g.cur_year_tick
  for _, u in ipairs(df.global.world.units.active) do
    -- caged creatures have no position of their own
    if dfhack.units.isActive(u) and not dfhack.units.isDead(u) and not u.flags1.caged and u.pos.x >= 0
       and not dfhack.maps.getTileFlags(u.pos).hidden then
      local log = u.reports
      local age = log.last_year[0] == g.cur_year and tick - log.last_year_tick[0] or 9999
      if #log.log[0] > 0 and age >= 0 and age < 60 then
        local rank = dfhack.units.isCitizen(u) and 3 or (dfhack.units.isDanger(u) and 2 or 1)
        if not out.fighter or rank > out.fighter.rank then
          out.fighter = {id = u.id, x = u.pos.x, y = u.pos.y, z = u.pos.z, label = unit_name(u), rank = rank}
        end
      end
    end
  end
  local best
  local events = {}
  for i = #r - 1, 0, -1 do
    local rep = r[i]
    if rep.id <= ${since} then break end
    if rep.pos.x >= 0 then
      local t = dfhack.df2utf(rep.text)
      local low = t:lower()
      local score, c = 0, nil
      local accident = low:find(' cancels ', 1, true) and low:find('unconscious', 1, true)
      if accident then score, c = 2, 'news' end
      if not accident then for _, w in ipairs(HURT) do if low:find(w, 1, true) then score, c = 3, 'fights' end end end
      if score == 0 and out.hostile and (df.announcement_type[rep.type] or ''):find('COMBAT') then score, c = 3, 'fights' end
      -- blows and battle cries name "the human merchant" too, but they are not news about a caravan
      local kind = df.announcement_type[rep.type] or ''
      if score == 0 and not kind:find('COMBAT') and not kind:find('CONVERSATION') then for _, w in ipairs(NEWS) do if low:find(w[1], 1, true) then score, c = 2, w[2] break end end end
      if score > 0 and #events < 8 then events[#events + 1] = {x = rep.pos.x, y = rep.pos.y, z = rep.pos.z, text = t, score = score, cat = c} end
      if score > 0 and (not best or score > best.score) then best = {x = rep.pos.x, y = rep.pos.y, z = rep.pos.z, text = t, score = score, cat = c} end
    end
  end
  out.event = best
  out.events = events
  out.last = #r > 0 and r[#r - 1].id or ${since}
  local f = ${followId ?? -1} >= 0 and df.unit.find(${followId ?? -1})
  if f and not dfhack.units.isDead(f) then out.follow = {id = f.id, x = f.pos.x, y = f.pos.y, z = f.pos.z, label = unit_name(f)} end
  out.view = ${VIEW}
  emit(out)`;
// The visible map rectangle, so a walking subject only moves the view when it nears the edge.
const VIEW = `try(function() local v = df.global.gps.main_viewport
  return {x = df.global.window_x, y = df.global.window_y, z = df.global.window_z, w = v.dim_x, h = v.dim_y} end)`;

let lastReport = -1;
let freshWait = true;
// Things worth showing that happened while the camera was busy: shown next instead of lost.
let pending = [];
const KEEP = { 3: 8000, 2: 40000 };
export function directorReset(reportId) {
  lastReport = reportId; camera.log = []; freshWait = true;
  const now = Date.now();
  pending = pending.map((e) => ({ ...e, at: now })); // no game time passed while paused
}
export function queueEvents(list, events, now) {
  const kept = list.filter((e) => now - e.at < KEEP[e.score]);
  for (const e of [...(events ?? [])].reverse()) if (!kept.some((k) => k.text === e.text)) kept.push({ ...e, at: now });
  return kept.slice(-12);
}
// Slow the game while a real fight is on screen, and give the player's own speed back afterwards. The old cap is kept
// inside the game, so it is restored even if this server was restarted in between.
const FIGHT_FPS = 35;
let slow = false;
async function slowMotion(on) {
  if (on === slow) return;
  slow = on;
  await lua(on
    ? `local cam = dfhack.df_bridge_cam or {} dfhack.df_bridge_cam = cam
       if not cam.fps and df.global.enabler.fps > ${FIGHT_FPS} then cam.fps = df.global.enabler.fps df.global.enabler.fps = ${FIGHT_FPS} end emit(true)`
    : `local cam = dfhack.df_bridge_cam if cam and cam.fps then df.global.enabler.fps = cam.fps cam.fps = nil end emit(true)`);
}
export async function directorEnd() { slow = true; await slowMotion(false); }

// Re-centre only when the subject changes level or walks into the outer quarter of the screen: re-centring
// on every few steps made the view lurch while a dwarf walked across a room.
let view = null;
const moved = (p) => {
  if (!p) return false;
  if (!view?.w) return p.z !== camera.last.z || Math.abs(p.x - camera.last.x) > 4 || Math.abs(p.y - camera.last.y) > 4;
  const mx = Math.floor(view.w / 4), my = Math.floor(view.h / 4);
  return p.z !== view.z || p.x < view.x + mx || p.x >= view.x + view.w - mx || p.y < view.y + my || p.y >= view.y + view.h - my;
};

// A tour shot lasts at least TOUR_MIN; it keeps going up to TOUR_MAX while the dwarf is still doing the same thing.
// Pure choice of the next tour shot (tested in scripts/smoke.mjs): taste, then what was shown lately. A subject shown
// recently and an activity shown recently both lose out, so the tour moves between people, trades and rooms.
export function pickScene(scenes, { prefs = {}, recent = [], recentActs = [] } = {}) {
  return scenes
    .map((sc) => ({ ...sc, w: sc.score * weight(sc.cat, prefs) * (recent.includes(sc.id ?? sc.key) ? 0.25 : 1)
      * 0.5 ** recentActs.filter((act) => act === (sc.act ?? sc.cat)).length }))
    .filter((sc) => sc.w > 0)
    .sort((a, b) => b.w - a.w)[0];
}
const HANDS_OFF = 25000; // the player scrolled away: only a fight or a hostile takes the view back sooner
const TOUR_MIN = 9000, TOUR_MAX = 18000, TOUR_CHECK = 2500;
let lastTourCheck = 0;

export async function directorStep() {
  if (camera.mode === "off") return;
  const { value: s } = await lua(SCAN(lastReport, camera.followId, freshWait));
  if (!s) return;
  freshWait = false;
  lastReport = s.last ?? lastReport;
  view = s.view ?? view;
  const now = Date.now();
  if (s.player_moved) {
    camera.handsOff = now + HANDS_OFF;
    camera.subject = null;
    if (camera.log.at(-1) !== "(left to the player)") camera.log.push("(left to the player)");
  }
  pending = queueEvents(pending, s.events, now);
  await slowMotion(camera.slowmo && !!s.fighter && s.fighter.rank > 1 && weight("fights") > 0);
  const handsOff = now < camera.handsOff;
  if (handsOff && !(camera.mode === "auto" && (s.fighter?.rank > 1 || s.event?.score === 3 || s.hostile))) return;

  if (camera.mode === "follow") {
    if (s.follow && moved(s.follow)) await cameraTo(s.follow.x, s.follow.y, s.follow.z, `following ${s.follow.label}`);
    return;
  }

  // keep the current subject for a while so the view does not flicker; better things may interrupt
  const held = now - camera.lastSwitch;
  const rank = { fight: 4, hostile: 3, news: 2, tour: 1 };
  const cur = camera.subject;
  const canTake = (kind, minHold) => !cur || rank[kind] > rank[cur.kind] || held > minHold;

  // 1. real fighting: stay with the fighters, not the spot of the last blow
  if (s.fighter && weight("fights") > 0 && (cur?.kind === "fight" || canTake("fight", 6000))) {
    const f = cur?.kind === "fight" && cur.id !== undefined && s.fighter.rank <= cur.rank && held < 8000
      ? (cur.id === s.fighter.id ? s.fighter : null) : s.fighter;
    if (!f) return; // another fighter is in the news; keep this shot a little longer
    if (cur?.kind !== "fight" || cur.id !== f.id) {
      camera.subject = { kind: "fight", cat: "fights", id: f.id, rank: f.rank, label: f.label };
      camera.lastSwitch = now;
      return cameraTo(f.x, f.y, f.z, `fight: ${f.label}`, `Camera: ${f.label} is fighting`);
    }
    if (moved(f)) await cameraTo(f.x, f.y, f.z);
    return;
  }
  if (s.event?.score === 3 && weight("fights") > 0 && canTake("fight", 6000)) {
    camera.subject = { kind: "fight", cat: "fights", label: s.event.text };
    camera.lastSwitch = now;
    return cameraTo(s.event.x, s.event.y, s.event.z, `fight: ${s.event.text}`);
  }
  // 2. a visible hostile: track it while it is on screen
  if (s.hostile && weight("hostiles") > 0 && (cur?.kind === "hostile" || canTake("hostile", 6000))) {
    if (cur?.kind !== "hostile" || cur.id !== s.hostile.id) {
      camera.subject = { kind: "hostile", cat: "hostiles", id: s.hostile.id, label: s.hostile.label };
      camera.lastSwitch = now;
      return cameraTo(s.hostile.x, s.hostile.y, s.hostile.z, `tracking hostile ${s.hostile.label}`,
        `Camera: hostile ${s.hostile.label}`);
    }
    if (moved(s.hostile)) await cameraTo(s.hostile.x, s.hostile.y, s.hostile.z, `tracking hostile ${s.hostile.label}`);
    return;
  }
  if (handsOff) return;
  // 3. news, weighted by preference (a disliked category needs to be rarer to win)
  const next = pending.filter((e) => e.score === 2 && weight(e.cat) > 0).sort((a, b) => weight(b.cat) - weight(a.cat) || a.at - b.at)[0];
  if (next && canTake("news", 6000 / weight(next.cat))) {
    pending = pending.filter((e) => e !== next);
    camera.subject = { kind: "news", cat: next.cat, label: next.text };
    camera.lastSwitch = now;
    return cameraTo(next.x, next.y, next.z, next.text);
  }
  // 4. quiet: tour the most interesting activity, rotating between subjects
  const touring = cur?.kind === "tour";
  if (camera.tour && (!cur || (touring ? held > TOUR_MIN : held > 12000)) && now - lastTourCheck > TOUR_CHECK) {
    lastTourCheck = now;
    const { value: scenes } = await luaFile("scenes", {});
    // stay on a dwarf who is still busy with the same thing, up to TOUR_MAX
    const still = touring && held < TOUR_MAX && (scenes ?? []).some((sc) =>
      sc.id !== undefined && sc.id === cur.id && sc.label === cur.label && sc.score >= 1.3); // dull work gets one short shot
    const pick = still ? null : pickScene(scenes ?? [], camera);
    if (pick) {
      camera.subject = { kind: "tour", cat: pick.cat, id: pick.id, label: pick.label };
      camera.lastSwitch = now;
      camera.recent = [pick.id ?? pick.key, ...camera.recent].slice(0, 8);
      camera.recentActs = [pick.act ?? pick.cat, ...camera.recentActs].slice(0, 5);
      // say on screen what the new shot is, so a cut is never a mystery
      return cameraTo(pick.x, pick.y, pick.z, `tour (${pick.cat}): ${pick.label}`, `Camera: ${pick.label}`);
    }
  }
  // while touring, keep the subject in view as it walks around
  if (cur?.kind === "tour" && cur.id !== undefined) {
    const { value: u } = await lua(`local u = df.unit.find(${cur.id}) if u then emit({x = u.pos.x, y = u.pos.y, z = u.pos.z}) else emit({}) end`);
    if (u?.x !== undefined && moved(u)) await cameraTo(u.x, u.y, u.z);
  }
}
