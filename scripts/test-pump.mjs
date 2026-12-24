// Where a screw pump lands and which way the water goes, for each of its four directions.
import assert from "node:assert/strict";
import { pumpLayout } from "../src/tools/designate.js";

export function testPump() {
  const at = (key) => pumpLayout({ key, x: 10, y: 20 });
  assert.deepEqual(at("Msu"), { w: 1, h: 2, tiles: [[10, 20], [10, 21]], intake: [10, 19], outlet: [10, 22] });
  assert.deepEqual(at("Msm"), { w: 1, h: 2, tiles: [[10, 20], [10, 21]], intake: [10, 22], outlet: [10, 19] });
  assert.deepEqual(at("Msh"), { w: 2, h: 1, tiles: [[10, 20], [11, 20]], intake: [9, 20], outlet: [12, 20] });
  assert.deepEqual(at("Msk"), { w: 2, h: 1, tiles: [[10, 20], [11, 20]], intake: [12, 20], outlet: [9, 20] });
  assert.equal(at("wc"), null);
  console.log("pump layout checks passed");
}
