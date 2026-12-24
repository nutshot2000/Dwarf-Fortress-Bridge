// The playbook and guides are what a model learns the bridge from, so every call they show must be real.
import assert from "node:assert/strict";
import { CORE_TOOLS, GUIDES, INSTRUCTIONS, guide } from "../src/core.js";

// Claude Code showed only the first ~4,080 characters of the server instructions.
const MAX_INSTRUCTIONS = 4000;

/** tools: the full profile's listTools() result. */
export function testGuides(tools) {
  const byName = new Map(tools.map((t) => [t.name, t.inputSchema.properties ?? {}]));
  const topics = byName.get("df_help").topic.enum;
  assert(INSTRUCTIONS.length <= MAX_INSTRUCTIONS, `PLAYBOOK.md is ${INSTRUCTIONS.length} characters; keep it under ${MAX_INSTRUCTIONS}`);
  for (const g of GUIDES) assert(INSTRUCTIONS.includes(g), `PLAYBOOK.md does not mention the guide "${g}"`);
  const wrong = [];
  let calls = 0;
  for (const [name, body] of [["PLAYBOOK", INSTRUCTIONS], ...GUIDES.map((g) => [g, guide(g)])]) {
    for (const [, tool] of body.matchAll(/\b(df_[a-z_]+)/g)) {
      if (!byName.has(tool)) wrong.push(`${name}: no tool ${tool}`);
      else if (name === "PLAYBOOK" && !CORE_TOOLS.includes(tool)) wrong.push(`${name}: ${tool} is not in the core profile`);
    }
    for (const [, topic] of body.matchAll(/df_help topic=([a-z]+)/g)) {
      if (!topics.includes(topic)) wrong.push(`${name}: no help topic ${topic}`);
    }
    for (const [, code] of body.matchAll(/`(df_[^`]+)`/g)) {
      const [tool, ...rest] = code.replace(/\s+/g, " ").split(" ");
      const props = byName.get(tool);
      if (!props) continue;
      calls++;
      for (const [, key, value] of rest.join(" ").matchAll(/(?:^| )([a-z_0-9]+)=("[^"]*"|[^ ]*)/g)) {
        const list = props[key]?.enum;
        if (!props[key]) wrong.push(`${name}: ${tool} has no argument ${key}`);
        else if (list && !/[.<]/.test(value) && !value.split("/").every((v) => list.includes(v))) wrong.push(`${name}: ${tool} ${key}=${value} is not an option`);
      }
    }
  }
  assert.deepEqual(wrong, []);
  console.log(`  ✓ playbook (${INSTRUCTIONS.length} characters) and ${GUIDES.length} guides: ${calls} calls match the tools`);
}

/** The next-goal helper, on made-up forts; reads the game's name tables but changes nothing. */
export async function testNextGoal(luaFile, lua) {
  const goal = async (facts) => (await luaFile("next_goal", { facts })).value;
  const first = await goal({ none: false });
  assert(first.stage.startsWith("1") && first.goal.includes("manager"));
  const early = { manager: true, food_store: true, carpenter: true, stoneworker: true, still: true, kitchen: true, beds: true };
  assert((await goal(early)).goal.includes("crop"), "an empty farm plot is not a farm");
  const all = { ...early, crops: true, dining: true, meeting: true, depot: true, gate: true, burrow: true, squad: true,
    hospital: true, temple: true, office: true, coffin: true };
  assert.equal((await goal(all)).missing, 0);
  const jobs = [...new Set([...guide("plan").matchAll(/job=([A-Za-z]+)/g)].map((m) => m[1]))];
  const { value: bad } = await lua(`local bad = {}
    for _, j in ipairs(ARGS.jobs) do if not df.job_type[j] then bad[#bad + 1] = j end end
    for _, z in ipairs{'DiningHall', 'MeetingHall', 'Office'} do if not df.civzone_type[z] then bad[#bad + 1] = z end end
    emit(table.concat(bad, ' '))`, { jobs });
  assert.equal(bad, "", `unknown to the game: ${bad}`);
  console.log("  ✓ next goal: stages in order, and every name it relies on exists in the game");
}
