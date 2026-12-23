// The camera director's pure choices: which tour shot is next, and which moments are kept for later.
import assert from "node:assert/strict";
import { pickScene, queueEvents } from "../src/camera.js";

export function testCamera() {
  const smooth = (id) => ({ id, cat: "building", act: "Smooth", score: 0.8 });
  const forge = { id: 9, cat: "crafting", act: "Forge", score: 1.8 };
  const hall = { key: "zone1", cat: "sights", act: "sights", score: 1.3 };
  assert.equal(pickScene([smooth(1), forge, smooth(2)]).id, 9);
  // a player who likes building still gets something else after a few smoothers
  const next = pickScene([smooth(3), hall], { prefs: { building: 2.5 }, recentActs: ["Smooth", "Smooth"] });
  assert.equal(next.key, "zone1");
  // the same subject does not come straight back; "never" really is never
  assert.equal(pickScene([forge, hall], { recent: [9], recentActs: ["Forge"] }).key, "zone1");
  assert.equal(pickScene([forge], { prefs: { crafting: 0 } }), undefined);
  // two things at once: both are kept, once each, and old ones lapse
  const a = { text: "a", score: 2 }, b = { text: "b", score: 2 };
  let q = queueEvents([], [b, a], 1000);
  assert.deepEqual(q.map((e) => e.text), ["a", "b"]);
  q = queueEvents(q, [a], 2000);
  assert.equal(q.length, 2);
  assert.equal(queueEvents(q, [], 60000).length, 0);
  console.log("camera choice checks passed");
}
