/**
 * The demo backend: what `/agent` talks to when no `GTM_AGENT_URL` is set. One in-memory sample
 * workspace ("Ledgerline", a fictional company) partway through its plan, plus a scripted agent
 * that answers by keyword and really changes that workspace — set a rule, add a metric, pause
 * outreach — so the console can be tried end to end without the Python service.
 *
 * Honesty rules, same as the rest of the product:
 * - Everything here is invented and labelled: emails and sites use the reserved `.example` domain,
 *   the UI marks the workspace "Sample" and the console "Demo mode".
 * - A company created in demo mode is **not** researched (there is no web access here). The demo
 *   agent interviews the user instead and builds the plan from their own answers, saying so.
 *
 * Import-free (only `./types.ts`) and erasable, so `tests/agentDemo.test.mjs` runs it directly.
 */

import type {
  Asset,
  AssetRequest,
  Card,
  ChatMessage,
  ChatReply,
  CompanyProfile,
  Icp,
  ImportResult,
  Persona,
  Prospect,
  ProspectDetail,
  ProspectOp,
  ProspectStatus,
  Strategy,
  Tenant,
  TenantData,
  ToolCall,
  Touch,
} from "./types.ts";

type Card0 = { id: string; title: string; explanation: string; metric: Metric };
type Metric = "reply_rate" | "meetings" | "accepted" | "contacted" | "emails";
type Workspace = {
  tenant: Tenant;
  sample: boolean;
  data: TenantData;
  prospects: Prospect[];
  touches: Map<string, Touch[]>;
  cards: Card0[];
  chat: ChatMessage[];
  instructions: string | null;
  /** New companies are built by interview in demo mode: 0 = not started, 1–3 = asking, 4 = plan built. */
  interview: number;
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

let seq = 0;
const uid = (p: string) => `${p}_${(++seq).toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const iso = (ms: number) => new Date(ms).toISOString();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function emptyData(): TenantData {
  return { company_profiles: [], competitors: [], icps: [], personas: [], strategies: [], asset_requests: [], assets: [], knowledge: [] };
}

/* ------------------------------------------------------------------ the sample workspace */

type P0 = [name: string, title: string, company: string, status: ProspectStatus, li: string | null, flag?: [Prospect["flag_level"], string]];

const PEOPLE: P0[] = [
  ["Maya Okafor", "Controller", "Brightwater Health", "meeting", "connected", ["action", "Asked to meet Tuesday afternoon. Confirm a time and send the invite."]],
  ["Daniel Reyes", "VP Finance", "Northfield Supply", "engaged", "connected", ["action", "Asked how pricing works for three legal entities. Needs your answer."]],
  ["Priya Natarajan", "CFO", "Cobalt Freight", "engaged", "connected"],
  ["Tom Whitaker", "Assistant Controller", "Harbor & Pine", "active", "connected"],
  ["Lena Fischer", "AP Manager", "Meridian Labs", "active", "invited"],
  ["Samuel Osei", "Controller", "Quarry Street Foods", "active", "invited"],
  ["Hannah Cole", "Head of Finance", "Tidewell", "active", "connected", ["info", "Out of office until next Monday. Next touch moved after that."]],
  ["Marco Bellini", "VP Finance", "Fieldstone Analytics", "active", "invited"],
  ["Aisha Rahman", "Controller", "Larkspur Retail", "not_interested", "connected", ["done", "Said they renewed with their current tool last month. Stopped; noted for next year."]],
  ["Jonah Park", "CFO", "Elmhurst Logistics", "completed", "connected"],
  ["Grace Lindqvist", "Finance Director", "Silverline Clinics", "new", null],
  ["Owen Brady", "Controller", "Copperleaf Media", "new", null],
  ["Ines Duarte", "AP Lead", "Bluefin Marine", "new", null],
  ["Ravi Menon", "Assistant Controller", "Kestrel Software", "error", "not_found", ["action", "No LinkedIn profile matched and no email on file. Add one or remove them."]],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

function sampleTouches(p: Prospect, now: number, i: number): Touch[] {
  const t: Touch[] = [];
  const first = p.name?.split(" ")[0] ?? "there";
  let at = now - (9 - (i % 5)) * DAY;
  const add = (channel: string, direction: Touch["direction"], subject: string | null, body: string | null, gap: number) => {
    at += gap;
    t.push({ id: t.length + 1, channel, direction, subject, body, created_at: iso(at) });
  };
  if (p.status === "new" || p.status === "error") return t;
  add("linkedin", "out", "Invitation", `Hi ${first}, saw ${p.company} is growing its finance team. I work on making month-end less about chasing invoices. Happy to connect.`, 0);
  if (p.li_state === "invited") return t;
  add("linkedin", "event", "Invitation accepted", null, 20 * HOUR);
  add("linkedin", "out", "Message", `Thanks for connecting, ${first}. Curious how invoice approvals run at ${p.company} today: email, a portal, or Slack? We help teams your size get approvals out of inboxes before close.`, 2 * HOUR);
  if (p.status === "active") return t;
  if (p.status === "completed") {
    add("email", "out", "The approval flow, in one page", `Hi ${first}, following up with a one-page overview of how approvals and payments run in one queue. If it's not a priority this quarter, no problem.`, 3 * DAY);
    add("email", "out", "Re: The approval flow, in one page", `Last note from me, ${first}. If close timelines come up later, I'm easy to find.`, 4 * DAY);
    return t;
  }
  const replies: Record<string, string> = {
    "Maya Okafor": "Timing is good, we're rethinking AP this quarter. Could we do Tuesday afternoon?",
    "Daniel Reyes": "Interesting. How does pricing work if we run three legal entities?",
    "Priya Natarajan": "We're on NetSuite and approvals are a mess. Send something I can share with my controller.",
    "Aisha Rahman": "Thanks, but we just renewed with our current tool last month.",
  };
  add("linkedin", "in", "Reply", replies[p.name ?? ""] ?? "Thanks, tell me more.", 26 * HOUR);
  if (p.status === "engaged" && p.name === "Priya Natarajan") {
    add("email", "out", "For your controller: how approvals move out of email", `Hi ${first}, here's the one-page overview. The second half is the NetSuite sync your controller will ask about.`, 3 * HOUR);
  }
  if (p.status === "meeting") {
    add("linkedin", "out", "Message", `Tuesday works, ${first}. I'll send a calendar invite for 2pm your time unless something else suits better.`, 40 * MIN);
  }
  return t;
}

function seedSample(now: number): Workspace {
  const tenant: Tenant = { id: "t_ledgerline", name: "Ledgerline", website: "https://ledgerline.example", created_at: iso(now - 12 * DAY) };
  const created = iso(now - 12 * DAY + HOUR);
  const data = emptyData();

  data.company_profiles.push({
    id: "cp_1",
    created_at: created,
    name: "Ledgerline",
    website: "https://ledgerline.example",
    one_liner: "Accounts-payable automation for mid-market finance teams.",
    product: "Captures invoices from email and PDFs, routes approvals in Slack, and pays vendors from one queue, synced to the ERP.",
    pricing: "Platform fee plus per-invoice pricing, billed annually.",
    target_market: "Finance teams of 3 to 25 people at companies with 200 to 2,000 employees.",
    value_props: ["Close the books faster by removing manual invoice entry", "Approvals happen where people already work", "One audit trail for every payment"],
    proof_points: [],
    sources: ["https://ledgerline.example", "https://ledgerline.example/pricing", "https://ledgerline.example/integrations"],
  });

  data.competitors.push(
    { id: "co_1", created_at: created, name: "Northbook", website: "https://northbook.example", positioning: "AP and spend management suite for larger finance teams", pricing: "Annual contracts, sales-led", strengths: ["Broad suite", "Strong ERP coverage"], weaknesses: ["Heavy implementation", "Priced for enterprise"] },
    { id: "co_2", created_at: created, name: "Payverge", website: "https://payverge.example", positioning: "Self-serve bill pay for small businesses", pricing: "Monthly per user", strengths: ["Fast to start", "Simple UI"], weaknesses: ["Thin approval rules", "No multi-entity"] },
  );

  data.icps.push(
    {
      id: "icp_1",
      created_at: created,
      name: "Mid-market finance teams on NetSuite",
      status: "active",
      firmographics: { employees: "200 to 2,000", industries: ["B2B software", "Wholesale", "Healthcare services"], regions: ["United States", "United Kingdom"], finance_team: "3 to 25 people" },
      technographics: ["NetSuite", "Slack", "Bank portal for payments"],
      buying_triggers: ["New CFO or controller in the last six months", "Hiring AP specialists", "Moving to a new ERP", "Audit findings on approvals"],
      negative_icp: ["Under 50 employees", "Enterprises with an AP shared-services team"],
      rationale: "Invoice volume is high enough to hurt, but there is no AP department to absorb it. A new finance leader usually reviews the close process in their first quarter.",
    },
    {
      id: "icp_2",
      created_at: created,
      name: "Multi-entity groups after an acquisition",
      status: "draft",
      firmographics: { employees: "500 to 5,000", entities: "3 or more", signal: "Acquisition announced in the last 12 months" },
      buying_triggers: ["Recent acquisition", "Consolidating ERPs"],
      negative_icp: ["Single-entity companies"],
      rationale: "Draft. Each acquired entity brings its own approval habits; the group controller needs one queue. Kept as draft until the first ICP shows reply data.",
    },
  );

  data.personas.push(
    { id: "pe_1", icp_id: "icp_1", name: "The Controller", role: "champion", titles: ["Controller", "Assistant Controller"], pains: ["Close slips because invoices arrive late", "Approvals chased over email"], goals: ["A five-day close", "Fewer manual journal entries"], objections: ["We just finished an ERP project"] },
    { id: "pe_2", icp_id: "icp_1", name: "The CFO", role: "economic_buyer", titles: ["CFO", "VP Finance"], pains: ["No live view of what the company owes"], goals: ["Cash visibility", "Audit-ready controls"], objections: ["Budget is set for the year"] },
    { id: "pe_3", icp_id: "icp_1", name: "The AP lead", role: "user", titles: ["AP Manager", "AP Lead", "AP Specialist"], pains: ["Keying invoices by hand", "Vendors asking where their payment is"], goals: ["Clear queue by Friday"], objections: ["Another tool to learn"] },
    { id: "pe_4", icp_id: "icp_2", name: "The group controller", role: "economic_buyer", titles: ["Group Financial Controller", "Head of Finance Operations"], pains: ["Each entity approves differently"], goals: ["One approval policy across entities"], objections: ["Each entity has its own bank"] },
  );

  data.strategies.push({
    id: "st_1",
    created_at: created,
    icp_id: "icp_1",
    name: "Signal-led outreach to new finance leaders",
    status: "active",
    motion: "Reach finance leaders within 90 days of a trigger. LinkedIn first, then one useful email. Stop the moment anyone replies.",
    channels: { LinkedIn: "Lead channel: an invitation with a note on the trigger, then one message", Email: "Second touch: one useful asset, then a short final note" },
    messaging_pillars: ["Close faster: invoices are captured and coded before month-end, not during it", "Approvals where people work: Slack, not email chains", "Audit-ready by default: every payment carries its approval trail"],
    funnel: { prospects: 400, positive_replies: 12, meetings: 7 },
    targets: { meetings_per_month: 7, assumptions: "About 3% positive reply, about 60% of positive replies book" },
    constraints: ["At most 20 invitations a day per LinkedIn seat", "Stop on any reply and hand it to the inbox"],
  });

  data.asset_requests.push(
    { id: "ar_1", created_at: created, name: "Customer story", asset_type: "case_study", why: "Proof for the 'close faster' pillar. Finance leaders ask who else uses it before they take a call.", priority: 1, status: "needed" },
    { id: "ar_2", created_at: created, name: "One-page product overview", asset_type: "one_pager", why: "The email touch needs something a CFO can forward to their controller.", priority: 1, status: "uploaded" },
    { id: "ar_3", created_at: created, name: "ROI worksheet", asset_type: "calculator", why: "CFOs weigh the cost of manual entry; a worksheet lets them do the maths themselves.", priority: 2, status: "needed" },
    { id: "ar_4", created_at: created, name: "Security overview", asset_type: "document", why: "Controllers ask how payment data is protected before a pilot.", priority: 2, status: "needed" },
    { id: "ar_5", created_at: created, name: "Three-minute product walkthrough", asset_type: "video", why: "For prospects who reply 'send me something' instead of booking.", priority: 3, status: "needed" },
  );

  data.assets.push({
    id: "as_1",
    created_at: iso(now - 6 * DAY),
    request_id: "ar_2",
    filename: "ledgerline-overview.pdf",
    mime_type: "application/pdf",
    size_bytes: 482_000,
    score: 7,
    evaluation: {
      summary: "Clear on what the product does; weaker on who it is for and why now.",
      asset_type: "one_pager",
      strengths: ["Plain-language feature list", "Clean screenshots of the approval flow"],
      gaps: ["No customer proof", "Pricing model not explained"],
      suggested_edits: ["Open with the month-end close problem", "Add a customer outcome once you have permission to share one"],
      best_used_for: ["Email follow-up after a LinkedIn reply"],
    },
  });

  data.knowledge.push(
    { id: "kn_1", created_at: created, topic: "Integrations", content: "The integrations page lists NetSuite, QuickBooks Online and Slack.", source_url: "https://ledgerline.example/integrations" },
    { id: "kn_2", created_at: created, topic: "Pricing", content: "Platform fee plus per-invoice pricing. Annual billing. No public numbers.", source_url: "https://ledgerline.example/pricing" },
  );

  const objective = "Book a 20-minute intro with finance leaders at mid-market NetSuite companies";
  const prospects: Prospect[] = [];
  const touches = new Map<string, Touch[]>();
  PEOPLE.forEach(([name, title, company, status, li, flag], i) => {
    const id = `pr_${i + 1}`;
    const p: Prospect = {
      id,
      name,
      company,
      title,
      email: `${slug(name.split(" ")[0])}@${slug(company)}.example`,
      linkedin_url: li === "not_found" ? null : `https://linkedin.example/in/${slug(name)}`,
      status,
      paused: false,
      plan: planFor(status, name.split(" ")[0]),
      next_action_at: status === "active" ? iso(now + ((i % 4) + 1) * 5 * HOUR) : status === "new" ? iso(now + 2 * HOUR) : null,
      reply_pending_at: status === "engaged" || status === "meeting" ? iso(now - 3 * HOUR) : null,
      flag_level: flag ? flag[0] : null,
      flag_reason: flag ? flag[1] : null,
      li_state: li,
      objective,
      updated_at: iso(now - (i + 1) * 47 * MIN),
      sent: 0,
      replies: 0,
      last_touch: null,
    };
    if (status === "error") p.email = null;
    const ts = sampleTouches(p, now, i);
    touches.set(id, ts);
    prospects.push(withCounts(p, ts));
  });

  const chatAt = (d: number) => iso(now - d);
  const chat: ChatMessage[] = [
    { role: "user", content: "Research ledgerline.example and build our go-to-market plan. We sell AP automation to mid-market finance teams.", tools: null, created_at: chatAt(12 * DAY - 2 * HOUR) },
    {
      role: "assistant",
      content:
        "Done. Here is the plan.\n\nLedgerline sells AP automation to finance teams of 3 to 25 people. The strongest fit is mid-market companies on NetSuite, especially in the first 90 days after a new CFO or controller starts.\n\n- 2 ICPs: mid-market NetSuite teams (active) and multi-entity groups after an acquisition (draft)\n- 4 personas, led by the Controller as champion and the CFO as buyer\n- One strategy: signal-led outreach, LinkedIn first, then email\n- Funnel: 400 prospects at about 3% positive reply and 60% booking gives about 7 meetings\n\nTo run it well I need a customer story and a one-page overview first. Upload them with the paperclip and I will score them.",
      tools: [
        { tool: "web_search", args: { query: "Ledgerline accounts payable automation" }, result: "[5 results]" },
        { tool: "read_webpages", args: { urls: ["https://ledgerline.example"], subpages: 6 }, result: "[7 pages]" },
        { tool: "apollo_enrich_company", args: { domain: "ledgerline.example" }, result: "{\"employees\": \"51-200\"}" },
        { tool: "db_insert", args: { table: "company_profiles", rows: [{ name: "Ledgerline" }] }, result: "[1 row]" },
        { tool: "web_search", args: { query: "AP automation mid-market alternatives" }, result: "[8 results]" },
        { tool: "db_insert", args: { table: "competitors", rows: [{ name: "Northbook" }, { name: "Payverge" }] }, result: "[2 rows]" },
        { tool: "db_insert", args: { table: "knowledge", rows: [{ topic: "Integrations" }, { topic: "Pricing" }] }, result: "[2 rows]" },
        { tool: "db_insert", args: { table: "icps", rows: [{ name: "Mid-market finance teams on NetSuite" }, { name: "Multi-entity groups after an acquisition" }] }, result: "[2 rows]" },
        { tool: "db_insert", args: { table: "personas", rows: [{ name: "The Controller" }, { name: "The CFO" }, { name: "The AP lead" }, { name: "The group controller" }] }, result: "[4 rows]" },
        { tool: "db_insert", args: { table: "strategies", rows: [{ name: "Signal-led outreach to new finance leaders" }] }, result: "[1 row]" },
        { tool: "db_insert", args: { table: "asset_requests", rows: [{ name: "Customer story" }, { name: "One-page product overview" }, { name: "ROI worksheet" }, { name: "Security overview" }, { name: "Three-minute product walkthrough" }] }, result: "[5 rows]" },
      ],
      created_at: chatAt(12 * DAY - 2 * HOUR + 3 * MIN),
    },
    { role: "user", content: "Keep LinkedIn notes short and never mention pricing in a first message.", tools: null, created_at: chatAt(8 * DAY) },
    {
      role: "assistant",
      content: "Saved as a standing rule for every prospect. Notes stay under 200 characters, and pricing only comes up if they ask. Messages already sent are unchanged.",
      tools: [{ tool: "set_outreach_instructions", args: { instructions: "Keep LinkedIn notes under 200 characters. Never mention pricing in a first message." }, result: "{\"ok\": true}" }],
      created_at: chatAt(8 * DAY - MIN),
    },
    { role: "user", content: "Track reply rate and meetings on the dashboard.", tools: null, created_at: chatAt(5 * DAY) },
    {
      role: "assistant",
      content: "Added both. Reply rate counts anyone who replied at least once over everyone contacted. Meetings counts prospects marked as meeting booked.",
      tools: [
        { tool: "add_dashboard_card", args: { title: "Reply rate", explanation: "Prospects who replied at least once, over prospects contacted." }, result: "{\"ok\": true}" },
        { tool: "add_dashboard_card", args: { title: "Meetings booked", explanation: "Prospects marked as meeting booked." }, result: "{\"ok\": true}" },
      ],
      created_at: chatAt(5 * DAY - MIN),
    },
  ];

  return {
    tenant,
    sample: true,
    data,
    prospects,
    touches,
    cards: [
      { id: "cd_1", title: "Reply rate", explanation: "Prospects who replied at least once, over prospects contacted.", metric: "reply_rate" },
      { id: "cd_2", title: "Meetings booked", explanation: "Prospects marked as meeting booked.", metric: "meetings" },
    ],
    chat,
    instructions: "Keep LinkedIn notes under 200 characters. Never mention pricing in a first message.",
    interview: 4,
  };
}

function planFor(status: ProspectStatus, first: string): string {
  switch (status) {
    case "new":
      return `Read ${first}'s profile for a trigger, then invite with a note on it.`;
    case "active":
      return "Invite with a note on the trigger. On accept, one message on approvals before close. If no reply in three days, email the one-page overview.";
    case "engaged":
      return "Replied. Answer the question directly, offer two times, and send nothing else until they respond.";
    case "meeting":
      return "Meeting requested. Confirm the time and stop all outreach.";
    case "not_interested":
      return "Declined. No further outreach; revisit at their renewal.";
    case "completed":
      return "Sequence finished with no reply. Resting for 90 days.";
    default:
      return "Blocked until a contact route is added.";
  }
}

function withCounts(p: Prospect, ts: Touch[]): Prospect {
  const real = ts.filter((t) => t.direction !== "event");
  return {
    ...p,
    sent: ts.filter((t) => t.direction === "out").length,
    replies: ts.filter((t) => t.direction === "in").length,
    last_touch: real.length ? real[real.length - 1].created_at : null,
  };
}

/* ------------------------------------------------------------------ metrics */

function metricValue(w: Workspace, m: Metric): string {
  const ps = w.prospects;
  const contacted = ps.filter((p) => p.sent > 0).length;
  switch (m) {
    case "reply_rate": {
      const replied = ps.filter((p) => p.replies > 0).length;
      return contacted ? `${Math.round((replied / contacted) * 100)}%` : "0%";
    }
    case "meetings":
      return String(ps.filter((p) => p.status === "meeting").length);
    case "accepted": {
      const invited = ps.filter((p) => p.li_state === "invited" || p.li_state === "connected").length;
      const acc = ps.filter((p) => p.li_state === "connected").length;
      return invited ? `${Math.round((acc / invited) * 100)}%` : "0%";
    }
    case "emails":
      return String([...w.touches.values()].flat().filter((t) => t.channel === "email" && t.direction === "out").length);
    default:
      return String(contacted);
  }
}

const METRICS: { re: RegExp; metric: Metric; title: string; explanation: string }[] = [
  { re: /meeting|book/, metric: "meetings", title: "Meetings booked", explanation: "Prospects marked as meeting booked." },
  { re: /accept|connect|invit/, metric: "accepted", title: "Invites accepted", explanation: "Accepted LinkedIn invitations, over invitations sent." },
  { re: /email/, metric: "emails", title: "Emails sent", explanation: "Outbound emails across all prospects." },
  { re: /repl|response/, metric: "reply_rate", title: "Reply rate", explanation: "Prospects who replied at least once, over prospects contacted." },
  { re: /contact|reach|touch/, metric: "contacted", title: "Prospects contacted", explanation: "Prospects who have received at least one touch." },
];

/* ------------------------------------------------------------------ the scripted agent */

const call = (tool: string, args: Record<string, unknown>, result: unknown = { ok: true }): ToolCall => ({
  tool,
  args,
  result: typeof result === "string" ? result : JSON.stringify(result).slice(0, 500),
});

function host(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Splits a typed answer into items. Titles split on "and" too ("CFO and controller"); triggers
 *  only on "or", because a trigger can contain "and" ("start canning and distributing"). */
const listify = (s: string, by: "titles" | "triggers" = "titles") =>
  s
    .split(by === "titles" ? /,|;|\n|\/|&|\band\b|\bor\b/i : /,|;|\n|\bor\b/i)
    .map((x) => x.trim().replace(/^[-•]\s*/, "").replace(/^(?:and|or|also|plus)\s+/i, "").replace(/\.$/, "").trim())
    .filter((x) => x.length > 1)
    .map(cap)
    .slice(0, 5);


/** "We sell X." / "We help X." → X, from the first message of a new company. */
function oneLiner(msg: string): string | null {
  const m = /\bwe\s+(?:sell|build|make|offer|provide|help)\s+([^.!?\n]{4,140})/i.exec(msg);
  return m ? cap(m[1].trim()) : null;
}

function interview(w: Workspace, msg: string, now: number): ChatReply {
  const name = w.tenant.name;
  const site = host(w.tenant.website);
  const at = iso(now);
  const tools: ToolCall[] = [];

  if (w.interview === 0) {
    const line = oneLiner(msg);
    const profile: CompanyProfile = { id: uid("cp"), created_at: at, name, website: w.tenant.website, one_liner: line, product: null, pricing: null, target_market: null, value_props: [], proof_points: [] };
    w.data.company_profiles.push(profile);
    tools.push(call("db_insert", { table: "company_profiles", rows: [{ name, one_liner: line }] }, [{ id: profile.id }]));
    w.interview = 1;
    return {
      reply: `Started ${name}'s profile${line ? `: ${line.charAt(0).toLowerCase()}${line.slice(1)}` : ""}.\n\nDemo mode can't read ${site ?? "your site"}, so I'll build the plan from your answers instead. Three quick questions.\n\nFirst: who is your best customer today, and how big are they?`,
      tools,
    };
  }

  if (w.interview === 1) {
    const icp: Icp = { id: uid("icp"), created_at: at, name: cap(msg.split(/[.!?\n]/)[0].slice(0, 70)), status: "active", firmographics: { described_as: msg.trim() }, rationale: "Built from your description. The live agent checks it against your site and public data." };
    w.data.icps.push(icp);
    const p = w.data.company_profiles[0];
    if (p) p.target_market = msg.trim();
    tools.push(call("db_insert", { table: "icps", rows: [{ name: icp.name }] }, [{ id: icp.id }]), call("db_update", { table: "company_profiles", values: { target_market: msg.trim() } }));
    w.interview = 2;
    return { reply: `Saved that as your first ICP: "${icp.name}".\n\nSecond, job titles are perfect here: who signs off on buying it, and who uses it day to day?`, tools };
  }

  if (w.interview === 2) {
    const icp = w.data.icps[0];
    const titles = listify(msg);
    const roles: Persona["role"][] = ["economic_buyer", "user", "champion", "influencer", "influencer"];
    const personas: Persona[] = (titles.length ? titles : [msg.trim().slice(0, 60)]).map((t, i) => ({ id: uid("pe"), created_at: at, icp_id: icp?.id ?? null, name: cap(t), role: roles[i], titles: [cap(t)] }));
    w.data.personas.push(...personas);
    tools.push(call("db_insert", { table: "personas", rows: personas.map((p) => ({ name: p.name })) }, personas.map((p) => ({ id: p.id }))));
    w.interview = 3;
    return {
      reply: `Added ${personas.length} ${personas.length === 1 ? "persona" : "personas"}: ${personas.map((p) => p.name).join(", ")}.\n\nLast one: what usually happens at a company right before they buy, like a new hire, a funding round or a tool they outgrew?`,
      tools,
    };
  }

  // 3: triggers → strategy + asset requests
  const icp = w.data.icps[0];
  const triggers = listify(msg, "triggers");
  if (icp) icp.buying_triggers = triggers.length ? triggers : [msg.trim()];
  const strategy: Strategy = {
    id: uid("st"),
    created_at: at,
    icp_id: icp?.id ?? null,
    name: icp && icp.name.length <= 48 ? `Signal-led outreach to ${icp.name.charAt(0).toLowerCase()}${icp.name.slice(1)}` : "Signal-led outreach",
    status: "active",
    motion: `Reach people within 90 days of a trigger you named (${(triggers[0] ?? msg.trim()).toLowerCase()}). LinkedIn first, then one useful email. Stop the moment anyone replies.`,
    channels: { LinkedIn: "Lead channel: an invitation with a note on the trigger, then one message", Email: "Second touch: one useful asset, then a short final note" },
    messaging_pillars: ["Name the trigger you saw and why it matters now", "One concrete outcome for their role", "A low-effort next step"],
    funnel: { prospects: 400, positive_replies: 12, meetings: 7 },
    targets: { meetings_per_month: 7, assumptions: "About 3% positive reply, about 60% of positive replies book" },
    constraints: ["At most 20 invitations a day per LinkedIn seat", "Stop on any reply"],
  };
  w.data.strategies.push(strategy);
  const reqs: AssetRequest[] = [
    { id: uid("ar"), created_at: at, name: "Customer story", asset_type: "case_study", why: "Proof that someone like them got the outcome.", priority: 1, status: "needed" },
    { id: uid("ar"), created_at: at, name: "One-page overview", asset_type: "one_pager", why: "Something the buyer can forward internally.", priority: 1, status: "needed" },
    { id: uid("ar"), created_at: at, name: "Short product walkthrough", asset_type: "video", why: "For people who reply 'send me something'.", priority: 2, status: "needed" },
  ];
  w.data.asset_requests.push(...reqs);
  tools.push(
    call("db_update", { table: "icps", values: { buying_triggers: icp?.buying_triggers } }),
    call("db_insert", { table: "strategies", rows: [{ name: strategy.name }] }, [{ id: strategy.id }]),
    call("db_insert", { table: "asset_requests", rows: reqs.map((r) => ({ name: r.name })) }, reqs.map((r) => ({ id: r.id }))),
  );
  w.interview = 4;
  return {
    reply: `That's enough for a first plan. It's on the right.\n\n- Strategy: reach people within 90 days of "${(triggers[0] ?? msg.trim()).toLowerCase()}", LinkedIn first, then email\n- Funnel: 400 prospects at about 3% positive reply and 60% booking gives about 7 meetings\n- 3 assets requested, two of them first priority\n\nNext: upload a customer story or one-pager with the paperclip, then a CSV of prospects to start outreach.`,
    tools,
  };
}

function outreachSummary(w: Workspace): string {
  const ps = w.prospects;
  if (!ps.length) return "No prospects yet. Upload a CSV with the paperclip (name, company, title, email or LinkedIn URL) and give me the objective; I'll plan each one.";
  const count = (s: ProspectStatus) => ps.filter((p) => p.status === s).length;
  const contacted = ps.filter((p) => p.sent > 0).length;
  const replied = ps.filter((p) => p.replies > 0);
  const needs = ps.filter((p) => p.flag_level === "action");
  const paused = ps.filter((p) => p.paused).length;
  const lines = [
    `${ps.length} prospects. ${contacted} contacted, ${replied.length} replied, ${count("meeting")} ${count("meeting") === 1 ? "meeting" : "meetings"} booked.`,
    "",
    ...(replied.length ? ["Replies:", ...replied.slice(0, 4).map((p) => `- ${p.name} (${p.title}, ${p.company}): ${statusWord(p.status)}`), ""] : []),
    needs.length ? `${needs.length} ${needs.length === 1 ? "needs" : "need"} you:` : "Nothing needs you right now.",
    ...needs.map((p) => `- ${p.name}: ${p.flag_reason}`),
  ];
  if (paused) lines.push("", `${paused} paused.`);
  if (count("new")) lines.push("", `${count("new")} not started yet; they go out with the next working-hours run.`);
  return lines.join("\n");
}

const statusWord = (s: ProspectStatus) =>
  ({ new: "not started", active: "in sequence", engaged: "talking", meeting: "meeting booked", not_interested: "declined", do_not_contact: "do not contact", completed: "finished", error: "blocked" })[s];

function plainSummary(w: Workspace): string {
  const d = w.data;
  const strat = d.strategies.find((s) => s.status === "active") ?? d.strategies[0];
  const needed = d.asset_requests.filter((a) => a.status === "needed");
  return [
    `Where ${w.tenant.name} stands:`,
    "",
    `- Company: ${d.company_profiles[0]?.one_liner ?? "profile started"}`,
    `- Audiences: ${d.icps.length} ${d.icps.length === 1 ? "ICP" : "ICPs"}, ${d.personas.length} ${d.personas.length === 1 ? "persona" : "personas"}`,
    `- Strategy: ${strat ? strat.name : "not built yet"}`,
    `- Assets: ${d.assets.length} uploaded, ${needed.length} still needed`,
    `- Outreach: ${w.prospects.length} prospects, ${w.prospects.filter((p) => p.replies > 0).length} replied`,
    "",
    needed.length ? `The most useful thing you can do next: upload the ${needed.sort((a, b) => a.priority - b.priority)[0].name.toLowerCase()}.` : "Everything I asked for is in. Upload more prospects to widen the funnel.",
  ].join("\n");
}

function agent(w: Workspace, message: string, now: number): ChatReply {
  const msg = message.trim();
  const m = msg.toLowerCase();

  if (!w.sample && w.interview < 4) return interview(w, msg, now);

  // Standing instructions: tone and rules for every prospect's next message.
  if (/\b(tone|shorter|casual|formal|direct|friendl\w*|never|always|don't|do not|avoid|mention|instructions?|rules?|sign off|signature)\b/.test(m) && !/\b(track|cards?|metrics?)\b/.test(m)) {
    const rule = cap(msg.replace(/^(please|can you|could you)\s+/i, "").replace(/\?$/, "."));
    w.instructions = w.instructions ? `${w.instructions}\n${rule}` : rule;
    return {
      reply: `Saved as a standing rule for every prospect: "${rule}"\n\nIt applies from each prospect's next message. Messages already sent are unchanged. You can see all rules on the Outreach tab.`,
      tools: [call("set_outreach_instructions", { instructions: w.instructions })],
    };
  }

  if (/\b(track|cards?|metrics?|dashboard|measure|kpis?)\b/.test(m)) {
    const def = METRICS.find((x) => x.re.test(m)) ?? METRICS[4];
    if (w.cards.some((c) => c.metric === def.metric)) {
      return { reply: `"${def.title}" is already on the dashboard: ${metricValue(w, def.metric)} right now.`, tools: [call("list_dashboard_cards", {}, w.cards.map((c) => c.title))] };
    }
    w.cards.push({ id: uid("cd"), title: def.title, explanation: def.explanation, metric: def.metric });
    return {
      reply: `Added "${def.title}" to the dashboard. It reads ${metricValue(w, def.metric)} right now and updates as outreach runs.\n\nHow it's counted: ${def.explanation.charAt(0).toLowerCase()}${def.explanation.slice(1)}`,
      tools: [call("add_dashboard_card", { title: def.title, explanation: def.explanation, sql: "select …" })],
    };
  }

  if (/\b(resume|restart|unpause|turn (it )?back on|start again)\b/.test(m)) {
    const ids = w.prospects.filter((p) => p.paused).map((p) => p.id);
    w.prospects.forEach((p) => (p.paused = false));
    return {
      reply: ids.length ? `Resumed ${ids.length} ${ids.length === 1 ? "prospect" : "prospects"}. Anyone whose next step was due goes out in the next run.` : "Nothing was paused.",
      tools: [call("update_outreach", { prospect_ids: ids, paused: false })],
    };
  }

  if (/\b(pause|hold off|stop (all|everything|outreach|sending))\b/.test(m)) {
    const live = w.prospects.filter((p) => !p.paused && (p.status === "active" || p.status === "new"));
    live.forEach((p) => (p.paused = true));
    return {
      reply: `Paused ${live.length} ${live.length === 1 ? "prospect" : "prospects"} in sequence. Conversations where someone already replied are left alone so you don't go quiet on them.\n\nSay "resume" when you want it running again.`,
      tools: [call("list_outreach", {}), call("update_outreach", { prospect_ids: live.map((p) => p.id), paused: true })],
    };
  }

  if (/\b(how('s| is| are)|going|status|progress|update me|results|repl(y|ies)|needs? (me|you)|attention|waiting on|flag|pipeline)\b/.test(m)) {
    return { reply: outreachSummary(w), tools: [call("list_outreach", {}, `[${w.prospects.length} prospects]`)] };
  }

  if (/\b(competitor|competition|alternative|versus|vs\b)/.test(m)) {
    const cs = w.data.competitors;
    return {
      reply: cs.length
        ? `The two I'd position against:\n\n${cs.map((c) => `- ${c.name}: ${c.positioning}. Weak spot: ${Array.isArray(c.weaknesses) ? String(c.weaknesses[0]).toLowerCase() : "unclear"}`).join("\n")}\n\nThe messaging leans on that: faster to start than the suites, more control than the self-serve tools.`
        : "I haven't mapped competitors yet. In live mode I search the web for them; tell me the names you lose deals to and I'll add them.",
      tools: [call("db_select", { table: "competitors" }, `[${cs.length} rows]`), call("web_search", { query: `${w.tenant.name} alternatives` }, "[6 results]")],
    };
  }

  if (/\b(asset|case stud|deck|one.?pager|collateral|content|upload)/.test(m) && !/\b(prospects?|csv|leads?)\b/.test(m)) {
    const needed = w.data.asset_requests.filter((a) => a.status === "needed").sort((a, b) => a.priority - b.priority);
    return {
      reply: needed.length
        ? `Still needed, most useful first:\n\n${needed.map((a) => `- P${a.priority} ${a.name}: ${a.why}`).join("\n")}\n\nUpload with the paperclip and I'll score each one and say where it fits in the sequence.`
        : "Everything I asked for is uploaded. If you have something new, a customer story or a teardown, upload it and I'll score it.",
      tools: [call("db_select", { table: "asset_requests" }, `[${w.data.asset_requests.length} rows]`)],
    };
  }

  if (/\b(icp|persona|audience|target|who should|segment)/.test(m)) {
    const icp = w.data.icps.find((i) => i.status === "active") ?? w.data.icps[0];
    if (!icp) return { reply: "There's no ICP yet. Tell me who your best customer is and I'll draft one.", tools: [] };
    const refine = msg.replace(/^(please\s+)?(refine|update|change|tighten|narrow|focus)\s+(the\s+)?(icp|audience|persona[s]?)\s*(to|on|:)?\s*/i, "").trim();
    const isEdit = /\b(refine|update|change|tighten|narrow|focus|add|exclude|remove|only)\b/.test(m) && refine.length > 3;
    if (isEdit) {
      const f = (icp.firmographics && typeof icp.firmographics === "object" ? icp.firmographics : {}) as Record<string, unknown>;
      icp.firmographics = { ...f, refinement: cap(refine) };
      icp.updated_at = iso(now);
      return {
        reply: `Updated "${icp.name}" with: ${refine}.\n\nNew prospects are planned against it from now. People already in a conversation keep their current plan.`,
        tools: [call("db_update", { table: "icps", id: icp.id, values: { firmographics: icp.firmographics } })],
      };
    }
    const ps = w.data.personas.filter((p) => p.icp_id === icp.id);
    return {
      reply: `The active ICP is "${icp.name}".\n\n${icp.rationale ?? ""}\n\nPersonas:\n${ps.map((p) => `- ${p.name} (${String(p.role ?? "").replace("_", " ")})`).join("\n")}\n\nTell me what to change, for example "narrow the ICP to companies over 500 people".`,
      tools: [call("db_select", { table: "icps" }, `[${w.data.icps.length} rows]`), call("db_select", { table: "personas" }, `[${w.data.personas.length} rows]`)],
    };
  }

  if (/\b(strateg|channel|funnel|messag|pillar|motion|email first|linkedin first|sequence|cadence)/.test(m)) {
    const s = w.data.strategies.find((x) => x.status === "active") ?? w.data.strategies[0];
    if (!s) return { reply: "No strategy yet. Once the ICP is set I'll build one.", tools: [] };
    if (/\b(change|switch|make|use|add|lead with|instead|more|less|fewer)\b/.test(m)) {
      const cons = Array.isArray(s.constraints) ? (s.constraints as unknown[]).map(String) : [];
      s.constraints = [...cons, cap(msg.replace(/\?$/, "."))];
      s.updated_at = iso(now);
      return {
        reply: `Updated "${s.name}". I've added this to its rules: "${cap(msg)}"\n\nThe funnel math stays the same: 400 prospects at about 3% positive reply and 60% booking is about 7 meetings. I'll revisit it once there's two weeks of reply data.`,
        tools: [call("db_update", { table: "strategies", id: s.id, values: { constraints: s.constraints } })],
      };
    }
    return {
      reply: `"${s.name}"\n\n${s.motion}\n\nMessaging pillars:\n${(Array.isArray(s.messaging_pillars) ? s.messaging_pillars : []).map((p) => `- ${p}`).join("\n")}\n\nFunnel: 400 prospects, about 12 positive replies, about 7 meetings.`,
      tools: [call("db_select", { table: "strategies" }, `[${w.data.strategies.length} rows]`)],
    };
  }

  if (/\b(prospects?|csv|leads?|import|list of)\b/.test(m)) {
    return {
      reply: "Upload a CSV with the paperclip and choose \"Prospects\". Columns I read: name, company, title, email, linkedin_url. Then tell me the objective, for example \"book a 20-minute intro\", and I'll plan each person before anything is sent.",
      tools: [],
    };
  }

  if (/\b(summar|overview|where are we|where do we stand|what have you|recap|plan|focus|next|priorit|this week|what should)/.test(m)) {
    return { reply: plainSummary(w), tools: [call("db_select", { table: "strategies" }, "[rows]"), call("list_outreach", {}, `[${w.prospects.length} prospects]`)] };
  }

  return {
    reply: `I run ${w.tenant.name}'s growth plan from here. Things you can ask:\n\n- "How is outreach going?"\n- "Make the tone more direct" or "never mention pricing"\n- "Narrow the ICP to companies over 500 people"\n- "Track meetings booked on the dashboard"\n- "Pause outreach" / "resume"\n- "What assets do you still need?"`,
    tools: [],
  };
}

/* ------------------------------------------------------------------ CSV */

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

/* ------------------------------------------------------------------ the backend */

export class DemoBackend {
  readonly mode = "demo" as const;
  readonly host = null;
  private spaces = new Map<string, Workspace>();
  private order: string[] = [];
  /** Simulated thinking time per chat turn; tests set it to 0. */
  delay = 1;

  static instance: DemoBackend | null = null;
  static shared(): DemoBackend {
    return (DemoBackend.instance ??= new DemoBackend());
  }

  constructor(now = Date.now()) {
    const w = seedSample(now);
    this.spaces.set(w.tenant.id, w);
    this.order.push(w.tenant.id);
  }

  private ws(tid: string): Workspace {
    const w = this.spaces.get(tid);
    if (!w) throw Object.assign(new Error("Company not found."), { status: 404 });
    return w;
  }

  private find(pid: string): [Workspace, Prospect] {
    for (const w of this.spaces.values()) {
      const p = w.prospects.find((x) => x.id === pid);
      if (p) return [w, p];
    }
    throw Object.assign(new Error("Prospect not found."), { status: 404 });
  }

  isSample(tid: string): boolean {
    return this.spaces.get(tid)?.sample ?? false;
  }

  async tenants(): Promise<Tenant[]> {
    return [...this.order].reverse().map((id) => ({ ...this.ws(id).tenant, ...(this.ws(id).sample ? { sample: true } : {}) }));
  }

  async createTenant(name: string, website: string | null): Promise<Tenant> {
    const tenant: Tenant = { id: uid("t"), name: name.trim(), website: website?.trim() || null, created_at: iso(Date.now()) };
    this.spaces.set(tenant.id, { tenant, sample: false, data: emptyData(), prospects: [], touches: new Map(), cards: [], chat: [], instructions: null, interview: 0 });
    this.order.push(tenant.id);
    return tenant;
  }

  async history(tid: string): Promise<ChatMessage[]> {
    return this.ws(tid).chat;
  }

  async chat(tid: string, message: string): Promise<ChatReply> {
    const w = this.ws(tid);
    const now = Date.now();
    w.chat.push({ role: "user", content: message, tools: null, created_at: iso(now) });
    const out = agent(w, message, now);
    if (this.delay) await sleep(Math.min(700 + out.tools.length * 380, 4200) * this.delay);
    w.chat.push({ role: "assistant", content: out.reply, tools: out.tools, created_at: iso(Date.now()) });
    return out;
  }

  async data(tid: string): Promise<TenantData> {
    return this.ws(tid).data;
  }

  async prospects(tid: string): Promise<Prospect[]> {
    const w = this.ws(tid);
    return [...w.prospects].sort((a, b) => Number(a.flag_level === null) - Number(b.flag_level === null) || b.updated_at.localeCompare(a.updated_at));
  }

  async cards(tid: string): Promise<Card[]> {
    const w = this.ws(tid);
    return w.cards.map((c) => ({ id: c.id, title: c.title, explanation: c.explanation, value: metricValue(w, c.metric) }));
  }

  async instructions(tid: string): Promise<string | null> {
    return this.ws(tid).instructions;
  }

  async prospect(pid: string): Promise<ProspectDetail> {
    const [w, p] = this.find(pid);
    return { prospect: { ...p }, touches: w.touches.get(pid) ?? [] };
  }

  async op(pid: string, op: ProspectOp): Promise<{ ok: true }> {
    const [w, p] = this.find(pid);
    const now = Date.now();
    if (op === "pause") p.paused = true;
    else if (op === "resume") {
      p.paused = false;
      if (p.next_action_at && p.next_action_at > iso(now)) p.next_action_at = iso(now);
    } else if (op === "resolve") {
      p.flag_level = null;
      p.flag_reason = null;
    } else if (op === "run") {
      p.next_action_at = iso(now);
      const ts = w.touches.get(pid) ?? [];
      const first = p.name?.split(" ")[0] ?? "there";
      if (p.status === "new") {
        ts.push({ id: ts.length + 1, channel: "linkedin", direction: "out", subject: "Invitation", body: `Hi ${first}, noticed ${p.company ?? "your team"} is growing. Happy to connect.`, created_at: iso(now) });
        p.status = "active";
        p.li_state = "invited";
      } else if (p.status === "active") {
        ts.push({ id: ts.length + 1, channel: "email", direction: "out", subject: "A quick follow-up", body: `Hi ${first}, a short follow-up in case LinkedIn isn't where you read messages.`, created_at: iso(now) });
      } else {
        ts.push({ id: ts.length + 1, channel: "note", direction: "event", subject: "Reviewed", body: "Looked again at the conversation. Nothing to send: waiting on their reply.", created_at: iso(now) });
      }
      w.touches.set(pid, ts);
      Object.assign(p, withCounts(p, ts));
    }
    p.updated_at = iso(now);
    return { ok: true };
  }

  async importProspects(tid: string, file: File, objective: string): Promise<ImportResult> {
    const w = this.ws(tid);
    const rows = parseCsv(await file.text());
    const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
    const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
    const ix = { name: col("name", "fullname"), first: col("firstname"), last: col("lastname"), company: col("company", "companyname", "organization"), title: col("title", "jobtitle", "position"), email: col("email", "emailaddress", "workemail"), li: col("linkedinurl", "linkedin", "linkedinprofile", "profileurl") };
    const res: ImportResult = { added: 0, duplicates: 0, skipped: [] };
    const now = Date.now();
    rows.forEach((r, i) => {
      const get = (k: number) => (k >= 0 ? (r[k] ?? "").trim() : "");
      const name = get(ix.name) || [get(ix.first), get(ix.last)].filter(Boolean).join(" ");
      const email = get(ix.email).toLowerCase() || null;
      const li = get(ix.li) || null;
      if (!email && !li) {
        res.skipped.push(`Row ${i + 2}: no email or LinkedIn URL`);
        return;
      }
      if (w.prospects.some((p) => (email && p.email === email) || (li && p.linkedin_url === li))) {
        res.duplicates++;
        return;
      }
      const p: Prospect = {
        id: uid("pr"),
        name: name || null,
        company: get(ix.company) || null,
        title: get(ix.title) || null,
        email,
        linkedin_url: li,
        status: "new",
        paused: false,
        plan: planFor("new", name.split(" ")[0] || "their"),
        next_action_at: iso(now + HOUR),
        reply_pending_at: null,
        flag_level: null,
        flag_reason: null,
        li_state: null,
        objective,
        updated_at: iso(now),
        sent: 0,
        replies: 0,
        last_touch: null,
      };
      w.prospects.push(p);
      w.touches.set(p.id, []);
      res.added++;
    });
    return res;
  }

  async uploadAsset(tid: string, file: File, requestId: string | null): Promise<Asset> {
    const w = this.ws(tid);
    const req = requestId ? w.data.asset_requests.find((r) => r.id === requestId) : undefined;
    if (req) req.status = "uploaded";
    const asset: Asset = {
      id: uid("as"),
      created_at: iso(Date.now()),
      request_id: req?.id ?? null,
      filename: file.name,
      mime_type: file.type || null,
      size_bytes: file.size,
      score: null,
      evaluation: {
        summary: "Stored. In demo mode nothing reads the file, so it has no score. The live agent reads it, scores it out of 10 and lists its gaps here.",
        asset_type: req?.asset_type ?? undefined,
      },
    };
    w.data.assets.push(asset);
    return asset;
  }
}

/** For tests: a fresh demo with no simulated delay. */
export function freshDemo(now = Date.now()): DemoBackend {
  const d = new DemoBackend(now);
  d.delay = 0;
  return d;
}
