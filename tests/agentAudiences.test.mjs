import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "../lib/audiences/table.ts";
import { AudienceBook, cleanLinkedIn, keysOf, matchAudience, preview, suggestMapping, suggestName, toCsv, toPeople } from "../lib/agent/audiences.ts";

const SHEET = [
  "First Name,Last Name,Job Title,Company Name,Work Email (primary),LinkedIn Profile,Region",
  "Ada,Byron,CTO,\"Analytical, Ltd\",ADA@analytical.example,https://www.linkedin.com/in/ada-byron/,UK",
  "No,Route,CEO,Nowhere,not-an-email,https://example.com/ada,US",
  "Ada,B.,,Analytical,,linkedin.com/in/Ada-Byron?trk=1,UK",
  "Grace,Hopper,Admiral,Navy,grace@navy.example,,US",
].join("\n");

test("headers are mapped by meaning, including first + last name and 'contains' matches", () => {
  const t = parseCsv(SHEET);
  const m = suggestMapping(t.headers);
  assert.deepEqual(m, { first_name: 0, last_name: 1, title: 2, company: 3, email: 4, linkedin_url: 5 });
});

test("rows become reachable people: cleaned, deduped on email or LinkedIn, extras kept", () => {
  const t = parseCsv(SHEET);
  const { people, noRoute, dupes } = toPeople(t.headers, t.rows, suggestMapping(t.headers));
  assert.equal(noRoute, 1, "a row with a bad email and a non-LinkedIn URL is left out");
  assert.equal(dupes, 1, "the same LinkedIn handle in another row is merged");
  assert.equal(people.length, 2);
  assert.deepEqual(people[0], {
    name: "Ada Byron",
    company: "Analytical, Ltd",
    title: "CTO",
    email: "ada@analytical.example",
    linkedin_url: "https://www.linkedin.com/in/ada-byron",
    extra: { Region: "UK" },
  });
  assert.equal(people[1].linkedin_url, null);
});

test("LinkedIn URLs are canonical and keyed by handle, whatever the spelling", () => {
  assert.equal(cleanLinkedIn("linkedin.com/in/Maya-Okafor?utm=x"), "https://www.linkedin.com/in/maya-okafor");
  assert.equal(cleanLinkedIn("https://linkedin.example/in/maya"), "https://linkedin.example/in/maya");
  assert.equal(cleanLinkedIn("https://www.linkedin.com/company/acme"), null);
  assert.deepEqual(keysOf({ email: "A@B.example", linkedin_url: "https://www.linkedin.com/in/X/" }), ["e:a@b.example", "l:x"]);
});

test("the preview counts who is already in outreach, and names the audience after the file", () => {
  const t = parseCsv(SHEET);
  const prospects = [{ email: "grace@navy.example", linkedin_url: null }];
  const p = preview("q1-cfo_list.xlsx", t.headers, t.rows, suggestMapping(t.headers), prospects);
  assert.deepEqual([p.rows, p.reachable, p.noRoute, p.dupes, p.inOutreach], [4, 2, 1, 1, 1]);
  assert.equal(p.suggestedName, "Q1 cfo list");
  assert.equal(suggestName(".csv"), "New audience");
});

test("the launch CSV uses the agent's header names, quotes safely and keeps extra columns", () => {
  const csv = toCsv([{ name: 'Ada "A" Byron', company: "Analytical, Ltd", title: null, email: "ada@a.example", linkedin_url: null, extra: { Region: "UK", Email: "dup" } }]);
  const t = parseCsv(csv);
  assert.deepEqual(t.headers, ["name", "company", "title", "email", "linkedin_url", "Region"]);
  assert.deepEqual(t.rows[0], ['Ada "A" Byron', "Analytical, Ltd", "", "ada@a.example", "", "UK"]);
});

test("a launch enrols each person once and never someone who is already a prospect", () => {
  const book = new AudienceBook();
  const person = (n, e) => ({ name: n, company: null, title: null, email: e, linkedin_url: null });
  book.add("t", { id: "a1", name: "Q1 CFOs", filename: null, created_at: "", columns: [], people: [person("A", "a@x.example"), person("B", "b@x.example"), person("C", "c@x.example")], launches: [] });
  book.add("t", { id: "a2", name: "Webinar", filename: null, created_at: "", columns: [], people: [person("B", "B@x.example"), person("D", "d@x.example")], launches: [] });
  assert.throws(() => book.add("t", { id: "a3", name: "q1 cfos", filename: null, created_at: "", columns: [], people: [], launches: [] }), /already have an audience/);
  const prospects = [{ id: "p1", email: "c@x.example", linkedin_url: null, status: "completed", sent: 3, replies: 0 }];
  const plan = book.plan("t", ["a1", "a2"], prospects);
  assert.deepEqual(plan.fresh.map((f) => f.person.name), ["A", "B", "D"]);
  assert.equal(plan.already, 1, "C is already a prospect, even a finished one");
  assert.equal(plan.people, 4, "B is in both audiences and counted once");
  assert.deepEqual(Object.fromEntries(plan.per), { a1: { enrolled: 2, already: 1 }, a2: { enrolled: 1, already: 0 } });
  book.record("t", plan, { strategy_id: "s", strategy_name: "S", objective: "o", at: "" }, () => "l");
  assert.equal(book.find("t", "a1").launches[0].enrolled, 2);
  const tagged = book.tag("t", [{ id: "p2", email: "b@x.example", linkedin_url: null }]);
  assert.deepEqual(tagged[0].audience_ids, ["a1", "a2"]);
  const s = book.summary(book.find("t", "a1"), [...prospects, { id: "p2", email: "a@x.example", linkedin_url: null, status: "engaged", sent: 2, replies: 1 }]);
  assert.deepEqual(s.stats, { enrolled: 2, contacted: 2, replied: 1, meetings: 0 });
});

test("free text finds the audience it names", () => {
  const list = [{ name: "NetSuite finance leaders" }, { name: "Q1 controllers, conference list" }];
  assert.equal(matchAudience(list, "launch on the q1 controllers")?.name, "Q1 controllers, conference list");
  assert.equal(matchAudience(list, "start the strategy for NetSuite finance leaders please")?.name, "NetSuite finance leaders");
  assert.equal(matchAudience(list, "launch it"), null);
});

test("a launch offers the objective last used with that strategy, else the default", async () => {
  const { objectiveFor, DEFAULT_OBJECTIVE } = await import("../lib/agent/audiences.ts");
  const auds = [
    { launches: [{ strategy_id: "s1", objective: "Old", at: "2026-01-01" }, { strategy_id: "s2", objective: "Webinar", at: "2026-03-01" }] },
    { launches: [{ strategy_id: "s1", objective: "Newer", at: "2026-02-01" }] },
  ];
  assert.equal(objectiveFor(auds, "s1"), "Newer");
  assert.equal(objectiveFor(auds, "s3"), DEFAULT_OBJECTIVE);
});
