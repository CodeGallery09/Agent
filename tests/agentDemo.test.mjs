import { test } from "node:test";
import assert from "node:assert/strict";
import { freshDemo } from "../lib/agent/demo.ts";
import { describeStep } from "../lib/agent/steps.ts";
import { suggestions } from "../lib/agent/plan.ts";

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

test("CSV import adds, dedupes and skips rows with no contact route", async () => {
  const d = freshDemo();
  const csv = 'Name,Company,Title,Email,LinkedIn URL\n"Ada Byron","Analytical, Ltd",CTO,ada@analytical.example,\nNo Route,Nowhere,CEO,,\nMaya Okafor,Brightwater Health,Controller,maya@brightwaterhealth.example,\n';
  const file = new File([csv], "p.csv", { type: "text/csv" });
  const r = await d.importProspects(SAMPLE, file, "Book intros");
  assert.deepEqual([r.added, r.duplicates, r.skipped.length], [1, 1, 1]);
  const ada = (await d.prospects(SAMPLE)).find((p) => p.name === "Ada Byron");
  assert.equal(ada.company, "Analytical, Ltd");
  await d.op(ada.id, "run");
  const det = await d.prospect(ada.id);
  assert.equal(det.touches.length, 1);
  assert.equal(det.prospect.status, "active");
  assert.equal(det.prospect.sent, 1);
});

test("every tool the demo agent reports is one the step reader knows", async () => {
  const d = freshDemo();
  const msgs = ["How is outreach going?", "What assets do you still need?", "Who are our competitors?", "Narrow the ICP to companies over 500 people", "Change the strategy to lead with email", "Give me a recap", "Track reply rate", "never mention discounts"];
  const tools = [...(await d.history(SAMPLE)).flatMap((m) => m.tools ?? [])];
  for (const m of msgs) tools.push(...(await d.chat(SAMPLE, m)).tools);
  for (const t of tools) assert.notEqual(describeStep(t).kind, "other", t.tool);
});

test("every suggestion chip gets a real answer, never the help menu", async () => {
  const d = freshDemo();
  const data = await d.data(SAMPLE);
  const chips = [...suggestions(data, await d.prospects(SAMPLE), "Done."), ...suggestions(data, [], "Done."), ...suggestions({ ...data, strategies: [] }, [], "Done.")];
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
