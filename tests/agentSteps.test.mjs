import { test } from "node:test";
import assert from "node:assert/strict";
import { artifactsOf, describeStep, toBlocks } from "../lib/agent/steps.ts";

test("describes web reads with host and linked pages", () => {
  const s = describeStep({ tool: "read_webpages", args: { urls: ["https://www.ledgerline.example/"], subpages: 10 } });
  assert.equal(s.label, "Read 11 pages on ledgerline.example");
  assert.equal(s.detail, "including 10 linked pages");
  assert.equal(s.kind, "web");
});

test("describes saves by table, singular and plural", () => {
  assert.equal(describeStep({ tool: "db_insert", args: { table: "icps", rows: [{ name: "A" }, { name: "B" }] } }).label, "Saved 2 ICPs");
  assert.equal(describeStep({ tool: "db_insert", args: { table: "company_profiles", rows: [{ name: "X" }] } }).label, "Saved company profile");
  assert.equal(describeStep({ tool: "db_update", args: { table: "strategies", id: "1", values: { name: "S" } } }).label, "Updated the strategy");
});

test("flags tool errors", () => {
  assert.equal(describeStep({ tool: "web_search", args: { query: "x" }, result: '{"error": "KeyError: EXA"}' }).error, true);
  assert.equal(describeStep({ tool: "web_search", args: { query: "x" }, result: '[{"title":"a"}]' }).error, false);
});

test("unknown tools still read as words", () => {
  assert.equal(describeStep({ tool: "some_new_tool", args: {} }).label, "some new tool");
});

test("artifacts group a turn's saves and skip failed calls", () => {
  const a = artifactsOf([
    { tool: "db_insert", args: { table: "icps", rows: [{}] } },
    { tool: "db_insert", args: { table: "icps", rows: [{}] } },
    { tool: "db_insert", args: { table: "personas", rows: [{}, {}, {}] } },
    { tool: "db_update", args: { table: "strategies", id: "1", values: {} } },
    { tool: "db_insert", args: { table: "assets", rows: [{}] }, result: '{"error":"boom"}' },
    { tool: "add_dashboard_card", args: { title: "Reply rate" } },
  ]);
  assert.deepEqual(a, [
    { view: "strategy", label: "2 ICPs", section: "audiences" },
    { view: "strategy", label: "3 personas", section: "audiences" },
    { view: "strategy", label: "Strategy updated", section: "strategy" },
    { view: "plan", label: "1 new metric", section: "metrics" },
  ]);
});

test("plain-text replies become paragraphs and lists", () => {
  assert.deepEqual(toBlocks("Done.\n\nSaved:\n- ICP\n- 3 personas\nNext: strategy"), [
    { type: "p", text: "Done." },
    { type: "p", text: "Saved:" },
    { type: "ul", items: ["ICP", "3 personas"] },
    { type: "p", text: "Next: strategy" },
  ]);
});
