import { test } from "node:test";
import assert from "node:assert/strict";
import { freshDemo } from "../lib/agent/demo.ts";
import { describeStep } from "../lib/agent/steps.ts";
import { suggestions } from "../lib/agent/plan.ts";
import { suggestMapping, toPeople } from "../lib/agent/audiences.ts";
import { parseCsv } from "../lib/audiences/table.ts";

const SAMPLE = "t_ledgerline";

test("the sample workspace is seeded, labelled and fictional", async () => {
  const d = freshDemo();
  const ts = await d.tenants();
  assert.equal(ts.length, 1);
  assert.equal(ts[0].sample, true);
  const data = await d.data(SAMPLE);
  assert.equal(data.icps.length, 2);
  assert.ok(data.strategies.length >= 1);
  const ps = await d.prospects(SAMPLE);
  assert.ok(ps.length >= 10);
  for (const p of ps) {
    if (p.email) assert.match(p.email, /\.example$/, `${p.email} must use the reserved .example domain`);
    if (p.linkedin_url) assert.match(p.linkedin_url, /^https:\/\/linkedin\.example\//);
  }
  // flagged prospects sort first, as the live API orders them
  const firstUnflagged = ps.findIndex((p) => p.flag_level === null);
  assert.ok(ps.slice(firstUnflagged).every((p) => p.flag_level === null));
});

test("a chat turn can add a metric, and its value is computed from the prospects", async () => {
  const d = freshDemo();
  const r = await d.chat(SAMPLE, "Track invites accepted on the dashboard");
  assert.equal(r.tools[0].tool, "add_dashboard_card");
  const cards = await d.cards(SAMPLE);
  const c = cards.find((x) => x.title === "Invites accepted");
  assert.ok(c);
  assert.match(String(c.value), /^\d+%$/);
  const again = await d.chat(SAMPLE, "track invites accepted");
  assert.match(again.reply, /already on the dashboard/);
  assert.equal((await d.cards(SAMPLE)).length, cards.length);
});

test("standing rules are appended, and pause/resume act on the prospects", async () => {
  const d = freshDemo();
  await d.chat(SAMPLE, "Make the tone more direct");
  assert.match(await d.instructions(SAMPLE), /tone more direct/);
  const p = await d.chat(SAMPLE, "Pause outreach");
  assert.equal(p.tools.at(-1).tool, "update_outreach");
  const paused = (await d.prospects(SAMPLE)).filter((x) => x.paused);
  assert.ok(paused.length > 0);
  assert.ok(paused.every((x) => x.status === "active" || x.status === "new"), "people mid-conversation are not paused");
  await d.chat(SAMPLE, "resume");
  assert.equal((await d.prospects(SAMPLE)).filter((x) => x.paused).length, 0);
});

test("a new company is built by interview from the user's own answers", async () => {
  const d = freshDemo();
  const t = await d.createTenant("Acme Robotics", "acme.example");
  const r1 = await d.chat(t.id, "Research acme.example. We sell warehouse picking robots.");
  assert.match(r1.reply, /can't read/);
  assert.equal((await d.data(t.id)).company_profiles[0].one_liner, "Warehouse picking robots");
  await d.chat(t.id, "Third-party logistics companies with 5 or more warehouses");
  await d.chat(t.id, "VP Operations, Site managers and Finance director");
  const r4 = await d.chat(t.id, "They lose a peak-season contract, or start leasing and staffing a new site");
  const data = await d.data(t.id);
  assert.deepEqual(data.icps[0].buying_triggers, ["They lose a peak-season contract", "Start leasing and staffing a new site"], "triggers split on 'or', never on 'and'");
  assert.equal(data.icps.length, 1);
  assert.deepEqual(data.personas.map((p) => p.name), ["VP Operations", "Site managers", "Finance director"]);
  assert.equal(data.strategies.length, 1);
  assert.ok(data.asset_requests.length >= 2);
  assert.match(r4.reply, /first plan/);
  assert.equal((await d.history(t.id)).length, 8);
});

test("an uploaded audience contacts nobody until a strategy is launched on it", async () => {
  const d = freshDemo();
  const t = parseCsv('Name,Company,Title,Email,LinkedIn URL\n"Ada Byron","Analytical, Ltd",CTO,ada@analytical.example,\nNo Route,Nowhere,CEO,,\nMaya Okafor,Brightwater Health,Controller,maya@brightwaterhealth.example,\n');
  const { people } = toPeople(t.headers, t.rows, suggestMapping(t.headers));
  const before = (await d.prospects(SAMPLE)).length;
  const a = await d.createAudience(SAMPLE, { name: "Webinar signups", filename: "w.csv", columns: t.headers, people });
  assert.equal(a.size, 2);
  assert.equal((await d.prospects(SAMPLE)).length, before, "saving an audience starts nothing");
  await assert.rejects(d.createAudience(SAMPLE, { name: "webinar SIGNUPS", filename: null, columns: [], people }), /already have an audience/);
  const dry = await d.launch(SAMPLE, { strategy_id: "st_1", audience_ids: [a.id], objective: "Book intros" }, true);
  assert.deepEqual([dry.enrolled, dry.already], [1, 1], "Maya is already a prospect");
  assert.equal((await d.prospects(SAMPLE)).length, before, "a dry run changes nothing");
  const r = await d.launch(SAMPLE, { strategy_id: "st_1", audience_ids: [a.id], objective: "Book intros" });
  assert.deepEqual([r.enrolled, r.already], [1, 1]);
  const ada = (await d.prospects(SAMPLE)).find((p) => p.name === "Ada Byron");
  assert.deepEqual([ada.status, ada.objective, ada.strategy_id, ada.audience_ids], ["new", "Book intros", "st_1", [a.id]]);
  const again = await d.launch(SAMPLE, { strategy_id: "st_1", audience_ids: [a.id], objective: "x" });
  assert.equal(again.enrolled, 0, "launching twice never contacts anyone twice");
  const detail = await d.audience(SAMPLE, a.id);
  assert.equal(detail.launches.length, 2);
  assert.ok(detail.people.every((p) => p.prospect_id));
  await d.op(ada.id, "run");
  assert.equal((await d.prospect(ada.id)).prospect.status, "active");
  await d.deleteAudience(SAMPLE, a.id);
  assert.ok((await d.prospects(SAMPLE)).some((p) => p.id === ada.id), "deleting the list leaves people in outreach");
});

test("the sample has a running audience and one waiting to launch, and chat can launch it", async () => {
  const d = freshDemo();
  const [q1, nets] = await d.audiences(SAMPLE);
  assert.equal(q1.name, "Q1 controllers, conference list");
  assert.equal(q1.launches.length, 0);
  assert.equal(q1.stats.enrolled, 2, "two of its people are already prospects");
  assert.equal(nets.stats.enrolled, nets.size);
  const r = await d.chat(SAMPLE, "Launch the strategy on the Q1 controllers");
  assert.equal(r.tools.at(-1).tool, "launch_audience");
  assert.match(r.reply, /20 people enter outreach; 2 were already in it/);
  const after = (await d.audiences(SAMPLE)).find((a) => a.id === q1.id);
  assert.equal(after.stats.enrolled, after.size);
  const none = await d.chat(SAMPLE, "launch it");
  assert.match(none.reply, /Which audience/);
});

test("every tool the demo agent reports is one the step reader knows", async () => {
  const d = freshDemo();
  const msgs = ["How is outreach going?", "What assets do you still need?", "Who are our competitors?", "Narrow the ICP to companies over 500 people", "Change the strategy to lead with email", "Give me a recap", "Track reply rate", "never mention discounts", "Which audiences do we have?", "Launch on Q1 controllers"];
  const tools = [...(await d.history(SAMPLE)).flatMap((m) => m.tools ?? [])];
  for (const m of msgs) tools.push(...(await d.chat(SAMPLE, m)).tools);
  for (const t of tools) assert.notEqual(describeStep(t).kind, "other", t.tool);
});

test("every suggestion chip gets a real answer, never the help menu", async () => {
  const d = freshDemo();
  const data = await d.data(SAMPLE);
  const auds = await d.audiences(SAMPLE);
  const chips = [...suggestions(data, await d.prospects(SAMPLE), auds, "Done."), ...suggestions(data, [], [], "Done."), ...suggestions({ ...data, strategies: [] }, [], [], "Done.")];
  const texts = chips.filter((c) => c.action.kind === "send").map((c) => c.action.text);
  assert.ok(texts.length >= 8);
  for (const t of texts) {
    const r = await d.chat(SAMPLE, t);
    assert.doesNotMatch(r.reply, /^I run .* growth plan from here/, `"${t}" fell through to the help menu`);
  }
});

test("plural and partial words still reach the right intent", async () => {
  const d = freshDemo();
  const cases = [
    ["Which assets are missing?", "asset_requests"],
    ["Who are our competitors?", "competitors"],
    ["Show me the personas", "personas"],
    ["Walk me through the channels", "strategies"],
  ];
  for (const [q, table] of cases) {
    const r = await d.chat(SAMPLE, q);
    assert.ok(r.tools.some((t) => t.args.table === table), `${q} → ${r.tools.map((t) => t.tool).join(",") || r.reply.slice(0, 40)}`);
  }
  assert.equal((await d.chat(SAMPLE, "Keep it friendly")).tools[0].tool, "set_outreach_instructions");
  assert.equal((await d.chat(SAMPLE, "Add these metrics: emails")).tools[0].tool, "add_dashboard_card");
});
