/**
 * The console's read of where a company stands: the six stages of the growth plan, what needs
 * the user, the single most useful next step, and the suggestion chips above the composer. All
 * derived from the agent's own tables and prospects, nothing stored. Pure and import-free
 * (tests/agentPlan.test.mjs).
 */

import type { Audience, Prospect, Tenant, TenantData } from "./types.ts";
import type { View } from "./steps.ts";

export type StageId = "company" | "icp" | "strategy" | "audiences" | "assets" | "outreach";
export type Stage = { id: StageId; title: string; status: "done" | "now" | "todo"; summary: string; view: View };

export type Action =
  | { kind: "send"; text: string }
  | { kind: "focus" }
  /** Open the upload for a new audience. */
  | { kind: "audience" }
  /** Open the launch dialog, optionally with an audience and a strategy already chosen. */
  | { kind: "launch"; audienceId?: string | null; strategyId?: string | null }
  | { kind: "asset"; requestId: string | null }
  | { kind: "prospect"; id: string };

export type Next = { title: string; detail: string; action: Action };
export type Need = { key: string; title: string; detail: string; action: Action };
export type Suggestion = { label: string; action: Action };

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

export function activeStrategy(d: TenantData) {
  return d.strategies.find((s) => s.status === "active") ?? d.strategies[0] ?? null;
}

export function neededAssets(d: TenantData) {
  return d.asset_requests.filter((a) => a.status === "needed").sort((a, b) => a.priority - b.priority);
}

/** Audiences nobody has launched a strategy on yet, newest first. */
export const waiting = (auds: Audience[]) => auds.filter((a) => !a.launches.length);

export function stages(d: TenantData, ps: Prospect[], auds: Audience[]): Stage[] {
  const profile = d.company_profiles[0];
  const strat = activeStrategy(d);
  const needed = neededAssets(d);
  const p1 = needed.filter((a) => a.priority === 1).length;
  const contacted = ps.filter((p) => p.sent > 0).length;
  const replied = ps.filter((p) => p.replies > 0).length;
  const meetings = ps.filter((p) => p.status === "meeting").length;

  const done: Record<StageId, boolean> = {
    company: !!profile,
    icp: d.icps.length > 0 && d.personas.length > 0,
    strategy: !!strat,
    audiences: auds.length > 0,
    assets: d.assets.length > 0 && p1 === 0,
    outreach: contacted > 0,
  };
  const list: Omit<Stage, "status">[] = [
    { id: "company", title: "Company", view: "strategy", summary: profile ? (profile.one_liner || profile.name || "Profile started") : "Not researched yet" },
    { id: "icp", title: "Ideal customer", view: "strategy", summary: done.icp ? `${n(d.icps.length, "ICP")} · ${n(d.personas.length, "persona")}` : d.icps.length ? `${n(d.icps.length, "ICP")} · no personas yet` : "Who to reach, not defined yet" },
    { id: "strategy", title: "Strategy", view: "strategy", summary: strat ? strat.name : "Not built yet" },
    {
      id: "audiences",
      title: "Audiences",
      view: "audiences",
      summary: auds.length
        ? `${n(auds.length, "audience")} · ${n(auds.reduce((k, a) => k + a.size, 0), "person", "people")}${waiting(auds).length ? ` · ${waiting(auds).length} not launched` : " · all launched"}`
        : "No people uploaded yet",
    },
    {
      id: "assets",
      title: "Assets",
      view: "assets",
      summary: d.asset_requests.length || d.assets.length ? `${n(d.assets.length, "uploaded", "uploaded")} · ${needed.length} still needed${p1 ? ` (${p1} first priority)` : ""}` : "None requested yet",
    },
    { id: "outreach", title: "Outreach", view: "outreach", summary: ps.length ? `${n(ps.length, "prospect")} · ${contacted} contacted · ${replied} replied · ${n(meetings, "meeting")}` : "No prospects yet" },
  ];
  let seenNow = false;
  return list.map((s) => {
    if (done[s.id]) return { ...s, status: "done" };
    if (!seenNow) {
      seenNow = true;
      return { ...s, status: "now" };
    }
    return { ...s, status: "todo" };
  });
}

export function needs(d: TenantData, ps: Prospect[]): Need[] {
  const out: Need[] = ps
    .filter((p) => p.flag_level === "action")
    .map((p) => ({ key: `p:${p.id}`, title: p.name ?? "A prospect", detail: p.flag_reason ?? "Needs a decision from you.", action: { kind: "prospect", id: p.id } as Action }));
  for (const a of neededAssets(d).filter((x) => x.priority === 1)) {
    out.push({ key: `a:${a.id}`, title: `Upload: ${a.name}`, detail: a.why ?? "Requested by your agent.", action: { kind: "asset", requestId: a.id } });
  }
  return out;
}

/**
 * The question the agent is waiting on, if its last reply ends a paragraph with one: the last
 * paragraph containing "?". While there is one, the plan points at the chat and the chips go quiet,
 * because a chip would answer the question with something else.
 */
export function awaitingQuestion(lastReply: string | null): string | null {
  if (!lastReply) return null;
  const last = lastReply.trim().split(/\n+/).pop() ?? "";
  // a closing list is a menu of options, and a quoted question is an example, not a question
  if (/^(?:[-•*]|\d+[.)])\s/.test(last) || !last.replace(/"[^"]*"|“[^”]*”/g, "").includes("?")) return null;
  const q = last.slice(0, last.lastIndexOf("?") + 1);
  const start = Math.max(q.lastIndexOf(". ", q.length - 2), q.lastIndexOf(": ", q.length - 2));
  return (start >= 0 ? q.slice(start + 2) : q).trim();
}

export function nextStep(t: Tenant, d: TenantData, ps: Prospect[], auds: Audience[], awaiting: string | null = null): Next {
  if (awaiting) return { title: "Answer your agent", detail: awaiting, action: { kind: "focus" } };
  const site = t.website ? t.website.replace(/^https?:\/\//, "").replace(/\/$/, "") : null;
  if (!d.company_profiles.length)
    return { title: "Research the company", detail: "Your agent reads the site and builds the profile.", action: { kind: "send", text: site ? `Research ${site} and build our go-to-market plan.` : `Research ${t.name} and build our go-to-market plan.` } };
  if (!d.icps.length || !d.personas.length)
    return { title: "Define who to reach", detail: "ICPs and the personas inside them.", action: { kind: "send", text: "Define our ICP and the personas we should target." } };
  if (!activeStrategy(d))
    return { title: "Build the strategy", detail: "Motion, channels, messaging and funnel math.", action: { kind: "send", text: "Build a go-to-market strategy for our main ICP." } };
  const flagged = ps.find((p) => p.flag_level === "action");
  if (flagged) return { title: `Reply to ${flagged.name ?? "a prospect"}`, detail: flagged.flag_reason ?? "They need a decision from you.", action: { kind: "prospect", id: flagged.id } };
  if (!auds.length) return { title: "Upload an audience", detail: "An Excel or CSV of the people to reach. Name it; nobody is contacted until you launch.", action: { kind: "audience" } };
  const ready = waiting(auds)[0];
  const strat = activeStrategy(d)!;
  if (ready)
    return {
      title: `Launch on ${ready.name}`,
      detail: `${n(ready.size, "person", "people")}${ready.stats.enrolled ? `, ${ready.stats.enrolled} already in outreach` : ""} · “${strat.name}”`,
      action: { kind: "launch", audienceId: ready.id, strategyId: strat.id },
    };
  const asset = neededAssets(d).find((a) => a.priority === 1);
  if (asset) return { title: `Upload the ${asset.name.toLowerCase()}`, detail: asset.why ?? "Your agent asked for it first.", action: { kind: "asset", requestId: asset.id } };
  return { title: "Check in on outreach", detail: "Replies, meetings and anything waiting on you.", action: { kind: "send", text: "How is outreach going?" } };
}

/** Chips above the composer. None while the agent is waiting on an answer to its own question. */
export function suggestions(d: TenantData | null, ps: Prospect[], auds: Audience[], lastReply: string | null): Suggestion[] {
  if (awaitingQuestion(lastReply)) return [];
  const send = (label: string, text = label): Suggestion => ({ label, action: { kind: "send", text } });
  if (!d || !d.company_profiles.length) return [];
  if (!activeStrategy(d)) return [send("Build the strategy", "Build a go-to-market strategy for our main ICP."), send("Show me the ICP", "Walk me through the ICP and personas.")];
  const ready = waiting(auds)[0];
  const launch: Suggestion[] = ready ? [{ label: `Launch on ${ready.name.length > 28 ? `${ready.name.slice(0, 27)}…` : ready.name}`, action: { kind: "launch", audienceId: ready.id } }] : [];
  if (!ps.length)
    return [
      ...(auds.length ? launch : [{ label: "Upload an audience", action: { kind: "audience" } } as Suggestion]),
      send("What assets do you still need?"),
      send("Walk me through the strategy"),
      send("Who are we up against?", "Who are our competitors?"),
    ];
  return [
    send("How is outreach going?"),
    send("What needs me?", "What needs my attention?"),
    ...launch,
    send("Make the tone more direct"),
    send("Track meetings booked", "Track meetings booked on the dashboard"),
    send("What should I focus on?", "What should I focus on this week?"),
  ];
}

/** Quick counts for the Outreach tab and its filter. */
export type Filter = "all" | "needs" | "active" | "talking" | "meetings" | "done";
export const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs", label: "Needs you" },
  { id: "active", label: "Active" },
  { id: "talking", label: "Talking" },
  { id: "meetings", label: "Meetings" },
  { id: "done", label: "Closed" },
];

export function inFilter(p: Prospect, f: Filter): boolean {
  switch (f) {
    case "needs":
      return p.flag_level === "action";
    case "active":
      return p.status === "active" || p.status === "new";
    case "talking":
      return p.status === "engaged";
    case "meetings":
      return p.status === "meeting";
    case "done":
      return p.status === "completed" || p.status === "not_interested" || p.status === "do_not_contact" || p.status === "error";
    default:
      return true;
  }
}

export const STATUS: Record<Prospect["status"], { label: string; tone: "" | "good" | "warn" | "bad" | "info" | "ink" }> = {
  new: { label: "Not started", tone: "" },
  active: { label: "In sequence", tone: "info" },
  engaged: { label: "Talking", tone: "good" },
  meeting: { label: "Meeting", tone: "ink" },
  not_interested: { label: "Declined", tone: "" },
  do_not_contact: { label: "Do not contact", tone: "bad" },
  completed: { label: "Finished", tone: "" },
  error: { label: "Blocked", tone: "bad" },
};
