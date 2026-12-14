import { test } from "node:test";
import assert from "node:assert/strict";
import { freshDemo } from "../lib/agent/demo.ts";
import { inFilter, needs, nextStep, stages, suggestions, FILTERS } from "../lib/agent/plan.ts";

const empty = { company_profiles: [], competitors: [], icps: [], personas: [], strategies: [], asset_requests: [], assets: [], knowledge: [] };
const tenant = { id: "t", name: "Acme", website: "https://acme.example/", created_at: "" };

test("a new company starts at research, with one stage in progress", () => {
  const s = stages(empty, [], []);
  assert.deepEqual(s.map((x) => x.status), ["now", "todo", "todo", "todo", "todo", "todo"]);
  const next = nextStep(tenant, empty, [], []);
  assert.deepEqual(next.action, { kind: "send", text: "Research acme.example and build our go-to-market plan." });
  assert.deepEqual(suggestions(empty, [], [], null), []);
});

test("the sample workspace: everything built, assets still owed, someone waiting on a reply", async () => {
  const d = freshDemo();
  const data = await d.data("t_ledgerline");
  const ps = await d.prospects("t_ledgerline");
  const auds = await d.audiences("t_ledgerline");
  const s = stages(data, ps, auds);
  assert.deepEqual(s.map((x) => [x.id, x.status]), [["company", "done"], ["icp", "done"], ["strategy", "done"], ["audiences", "done"], ["assets", "now"], ["outreach", "done"]]);
  // a person waiting on you outranks everything else
  const next = nextStep({ ...tenant, name: "Ledgerline" }, data, ps, auds);
  assert.equal(next.action.kind, "prospect");
  // with nobody waiting, the audience nobody has launched on comes next
  const calm = ps.map((p) => ({ ...p, flag_level: null }));
  assert.deepEqual(nextStep(tenant, data, calm, auds).action, { kind: "launch", audienceId: "au_2", strategyId: "st_1" });
  const ns = needs(data, ps);
  assert.ok(ns.some((x) => x.key.startsWith("p:")) && ns.some((x) => x.key.startsWith("a:")));
});

test("no suggestion chips while the agent is waiting on an answer", async () => {
  const d = freshDemo();
  const data = await d.data("t_ledgerline");
  const ps = await d.prospects("t_ledgerline");
  const auds = await d.audiences("t_ledgerline");
  const chips = suggestions(data, ps, auds, "Done. Here is the plan.");
  assert.ok(chips.some((c) => c.action.kind === "launch"), "an unlaunched audience is offered");
  assert.deepEqual(suggestions(data, ps, auds, "Who is your best customer today?"), []);
  assert.deepEqual(suggestions(data, [], [], "Done.")[0].action, { kind: "audience" }, "no people yet: upload an audience");
});

test("every prospect lands in All and in at most one other filter", async () => {
  const ps = await freshDemo().prospects("t_ledgerline");
  for (const p of ps) {
    assert.ok(inFilter(p, "all"));
    const others = FILTERS.filter((f) => f.id !== "all" && f.id !== "needs" && inFilter(p, f.id));
    assert.ok(others.length <= 1, `${p.name} is in ${others.map((f) => f.id)}`);
  }
});

test("the agent's open question is found, and the plan points at the chat", async () => {
  const { awaitingQuestion } = await import("../lib/agent/plan.ts");
  assert.equal(awaitingQuestion("Saved.\n\nFirst: who is your best customer today, and how big are they?"), "who is your best customer today, and how big are they?");
  assert.equal(awaitingQuestion("Done. Want me to start outreach? I can also wait."), "Want me to start outreach?");
  assert.equal(awaitingQuestion("All set."), null);
  assert.equal(awaitingQuestion("Things you can ask:\n\n- \"How is outreach going?\"\n- \"Pause outreach\""), null);
  assert.equal(awaitingQuestion('Try asking "what needs me?" any time.'), null);
  const n = nextStep(tenant, empty, [], [], "Who signs off?");
  assert.deepEqual(n.action, { kind: "focus" });
});

test("every interview turn of the demo ends on its question", async () => {
  const { awaitingQuestion } = await import("../lib/agent/plan.ts");
  const d = freshDemo();
  const t = await d.createTenant("Acme", "acme.example");
  for (const a of ["Research acme.example", "Hospitals with 200+ beds", "CFO and nurse managers"]) {
    const r = await d.chat(t.id, a);
    assert.ok(awaitingQuestion(r.reply), r.reply);
  }
  const last = await d.chat(t.id, "A new CFO");
  assert.equal(awaitingQuestion(last.reply), null);
});
