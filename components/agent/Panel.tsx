"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChartColumn,
  CircleCheck,
  Compass,
  ExternalLink,
  FileText,
  Flag,
  Gauge,
  LoaderCircle,
  Mail,
  MessageSquare,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  Telescope,
  TriangleAlert,
  Upload,
  Users,
  Zap,
  Rocket,
  Users as UsersIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { agentApi, type TenantState } from "@/lib/agent/client";
import { FILTERS, STATUS, inFilter, needs, nextStep, stages, type Action, type Filter } from "@/lib/agent/plan";
import type { Asset, ProspectDetail, ProspectOp, Tenant, Touch } from "@/lib/agent/types";
import type { View } from "@/lib/agent/steps";
import { EASE, Empty, Json, LinkedInGlyph, ago, human, initials } from "./ui";

type Common = { st: TenantState; tenant: Tenant; onAct: (a: Action) => void; onAsk: (text: string) => void; onView: (v: View) => void };

const Pill = ({ tone = "", children, plain }: { tone?: string; children: ReactNode; plain?: boolean }) => <span className={`cx-pill ${tone}${plain ? " plain" : ""}`}>{children}</span>;

function Card({ title, action, children, pad = true, sec }: { title?: ReactNode; action?: ReactNode; children: ReactNode; pad?: boolean; sec?: string }) {
  return (
    <section className="cx-card" data-sec={sec}>
      {title ? (
        <div className="cx-card-h">
          <h3>{title}</h3>
          {action}
        </div>
      ) : null}
      {pad ? <div className="cx-card-b">{children}</div> : children}
    </section>
  );
}

const Refine = ({ onClick, label = "Refine" }: { onClick: () => void; label?: string }) => (
  <button className="cx-btn sm ghost" onClick={onClick}>
    <Pencil /> {label}
  </button>
);

/* ================================================================== Plan */

export function PlanView({ st, tenant, onAct, onAsk, onView, awaiting, busy }: Common & { awaiting: string | null; busy: boolean }) {
  const s = stages(st.data, st.prospects, st.audiences);
  const done = s.filter((x) => x.status === "done").length;
  const next = nextStep(tenant, st.data, st.prospects, st.audiences, awaiting);
  const ns = needs(st.data, st.prospects);
  const NextIcon = next.action.kind === "focus" ? MessageSquare : next.action.kind === "send" ? Sparkles : next.action.kind === "audience" ? Upload : next.action.kind === "launch" ? Rocket : next.action.kind === "asset" ? Upload : MessageSquare;
  return (
    <div className="cx-pin">
      <section className="cx-card cx-plan-hero">
        <span className="cx-label">Growth plan</span>
        <h2>
          {done === s.length ? (
            <>
              Everything is <span className="cx-serif">running.</span>
            </>
          ) : (
            <>
              {done} of {s.length} stages <span className="cx-serif">in place.</span>
            </>
          )}
        </h2>
        <div className="cx-prog" aria-hidden="true">
          {s.map((x, i) => (
            <i key={x.id}>
              <motion.b initial={{ scaleX: 0 }} animate={{ scaleX: x.status === "done" ? 1 : x.status === "now" ? 0.35 : 0 }} transition={{ duration: 0.7, delay: 0.1 + i * 0.08, ease: EASE }} />
            </i>
          ))}
        </div>
      </section>

      <button className="cx-next" onClick={() => onAct(next.action)} disabled={busy} aria-busy={busy}>
        <span className="cx-next-ic">{busy ? <LoaderCircle className="cx-spin" /> : <NextIcon />}</span>
        <span>
          <span style={{ opacity: 0.6, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "var(--mono)" }}>{busy ? "In progress" : "Next step"}</span>
          <b>{busy ? "Your agent is on it" : next.title}</b>
          <span>{busy ? "This plan updates as soon as it answers." : next.detail}</span>
        </span>
        <span className="cx-go">
          <ArrowRight />
        </span>
      </button>

      <div data-sec="metrics" style={{ display: "grid", gap: 12 }}>
      <div className="cx-sec-h">
        <h2>Metrics</h2>
        <span className="cx-muted" style={{ fontSize: 12.5 }}>
          Defined by your agent
        </span>
        <button className="cx-btn sm line" onClick={() => onAsk("Track ")}>
          <Plus /> Ask for one
        </button>
      </div>
      {st.cards.length ? (
        <div className="cx-metrics">
          {st.cards.map((c) => (
            <section key={c.id} className={`cx-card cx-metric${c.error ? " err" : ""}`} title={c.error ?? undefined}>
              <b>{c.error ? "Couldn't compute" : c.value ?? "—"}</b>
              <span>{c.title}</span>
              <small>{c.explanation}</small>
            </section>
          ))}
        </div>
      ) : (
        <section className="cx-card">
          <Empty icon={<ChartColumn />} title="No metrics yet">
            Ask in plain words, for example &ldquo;track meetings booked&rdquo;. The agent writes the query and keeps it updated.
          </Empty>
        </section>
      )}
      </div>

      {ns.length ? (
        <Card title={<>Needs you <span className="cx-tab-n" style={{ marginLeft: 6 }}>{ns.length}</span></>} pad={false}>
          <div className="cx-needs" style={{ paddingTop: 6 }}>
            {ns.map((x) => (
              <button key={x.key} className="cx-need" onClick={() => onAct(x.action)}>
                <i aria-hidden="true" />
                <span>
                  <b>{x.title}</b>
                  <span>{x.detail}</span>
                </span>
                <span className="cx-go">
                  <ArrowRight />
                </span>
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      <Card title="Stages" pad={false}>
        <div className="cx-stages" style={{ paddingTop: 4 }}>
          {s.map((x) => (
            <button key={x.id} className={`cx-stage ${x.status}`} onClick={() => onView(x.view)}>
              <span className="cx-stage-ic">{x.status === "done" ? <Check /> : x.status === "now" ? <Zap /> : null}</span>
              <span>
                <b>{x.title}</b>
                <span>{x.summary}</span>
              </span>
              <span className="cx-go">
                <ArrowRight />
              </span>
            </button>
          ))}
        </div>
      </Card>

    </div>
  );
}

/* ================================================================== Strategy */

function Funnel({ value }: { value: unknown }) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return <Json value={value} />;
  const rows = Object.entries(value as Record<string, unknown>).filter(([, v]) => typeof v === "number") as [string, number][];
  if (rows.length < 2) return <Json value={value} />;
  const max = Math.max(...rows.map(([, v]) => v), 1);
  return (
    <div className="cx-funnel">
      {rows.map(([k, v], i) => (
        <div className="cx-funnel-row" key={k}>
          <span>{human(k)}</span>
          <motion.i style={{ width: `${Math.max((v / max) * 100, 2)}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, delay: 0.1 + i * 0.1, ease: EASE }} />
          <b>{v.toLocaleString()}</b>
        </div>
      ))}
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="cx-kv-row">
      <dt>{k}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const has = (v: unknown) => v != null && v !== "" && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Array.isArray(v) && !Object.keys(v as object).length);

export function StrategyView({ st, tenant, onAct, onAsk }: Common) {
  const d = st.data;
  const p = d.company_profiles[0];
  if (!p && !d.icps.length && !d.strategies.length)
    return (
      <div className="cx-pin">
        <section className="cx-card">
          <Empty icon={<Telescope />} title="Nothing researched yet" action={<button className="cx-btn primary sm" onClick={() => onAct(nextStep(tenant, d, st.prospects, st.audiences).action)}>Start research</button>}>
            Your agent reads the site, maps competitors and drafts the ICP, personas and strategy. It all lands here.
          </Empty>
        </section>
      </div>
    );
  return (
    <div className="cx-pin">
      {p ? (
        <Card sec="company" title="Company" action={<Refine onClick={() => onAsk("Update the company profile: ")} />}>
          <div className="cx-kv">
            {p.one_liner ? <p className="cx-lead">{p.one_liner}</p> : null}
            <dl className="cx-kv">
              {p.website ? (
                <Row k="Website">
                  <a href={p.website} target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                    {p.website.replace(/^https?:\/\//, "")}
                  </a>
                </Row>
              ) : null}
              {p.product ? <Row k="Product">{p.product}</Row> : null}
              {p.pricing ? <Row k="Pricing">{p.pricing}</Row> : null}
              {p.target_market ? <Row k="Target market">{p.target_market}</Row> : null}
              {has(p.value_props) ? (
                <Row k="Value">
                  <Json value={p.value_props} />
                </Row>
              ) : null}
              {has(p.proof_points) ? (
                <Row k="Proof">
                  <Json value={p.proof_points} />
                </Row>
              ) : null}
            </dl>
          </div>
        </Card>
      ) : null}

      <Card sec="icp" title="Ideal customer" action={<Refine onClick={() => onAsk("Refine the ICP: ")} />} pad={false}>
        {d.icps.length ? (
          <div style={{ paddingTop: 2 }}>
            {d.icps.map((icp) => {
              const ps = d.personas.filter((x) => x.icp_id === icp.id);
              return (
                <div className="cx-icp" key={icp.id}>
                  <div className="cx-icp-h">
                    <h4>{icp.name}</h4>
                    <Pill tone={icp.status === "active" ? "good" : ""}>{icp.status === "active" ? "Active" : icp.status === "draft" ? "Draft" : "Archived"}</Pill>
                  </div>
                  {icp.rationale ? <p className="cx-muted" style={{ fontSize: 13, lineHeight: 1.55 }}>{icp.rationale}</p> : null}
                  <dl className="cx-kv">
                    {has(icp.firmographics) ? (
                      <Row k="Who">
                        <Json value={icp.firmographics} chips />
                      </Row>
                    ) : null}
                    {has(icp.technographics) ? (
                      <Row k="Tech">
                        <Json value={icp.technographics} chips />
                      </Row>
                    ) : null}
                    {has(icp.buying_triggers) ? (
                      <Row k="Why now">
                        <Json value={icp.buying_triggers} />
                      </Row>
                    ) : null}
                    {has(icp.negative_icp) ? (
                      <Row k="Not a fit">
                        <Json value={icp.negative_icp} chips />
                      </Row>
                    ) : null}
                  </dl>
                  {ps.length ? (
                    <div className="cx-personas">
                      {ps.map((x) => (
                        <div className="cx-persona" key={x.id}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <b>{x.name}</b>
                            {x.role ? <span className="cx-tag">{human(x.role)}</span> : null}
                          </div>
                          {Array.isArray(x.titles) && x.titles.length && (x.titles as unknown[]).map(String).join(", ") !== x.name ? <p>{(x.titles as unknown[]).map(String).join(", ")}</p> : null}
                          {Array.isArray(x.pains) && x.pains.length ? <p>Pain: {String(x.pains[0])}</p> : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty icon={<Users />} title="No ICP yet">
            Ask your agent to define the ideal customer and the personas inside it.
          </Empty>
        )}
      </Card>

      {d.strategies.map((s, i) => (
        <Card key={s.id} sec={i === 0 ? "strategy" : undefined} title={<>Strategy <Pill tone={s.status === "active" ? "good" : ""}>{s.status === "active" ? "Active" : human(s.status)}</Pill></>} action={<Refine onClick={() => onAsk("Change the strategy: ")} />}>
          <div className="cx-kv">
            <p className="cx-lead" style={{ fontWeight: 600 }}>{s.name}</p>
            {s.motion ? <p className="cx-muted" style={{ fontSize: 13, lineHeight: 1.55 }}>{s.motion}</p> : null}
            <dl className="cx-kv">
              {has(s.channels) ? (
                <Row k="Channels">
                  <Json value={s.channels} chips />
                </Row>
              ) : null}
              {has(s.messaging_pillars) ? (
                <Row k="Messaging">
                  <Json value={s.messaging_pillars} />
                </Row>
              ) : null}
              {has(s.funnel) ? (
                <Row k="Funnel">
                  <Funnel value={s.funnel} />
                  <span className="cx-muted" style={{ fontSize: 11.5, display: "block", marginTop: 6 }}>The plan&apos;s math, not results.</span>
                </Row>
              ) : null}
              {has(s.targets) ? (
                <Row k="Targets">
                  <Json value={s.targets} />
                </Row>
              ) : null}
              {has(s.constraints) ? (
                <Row k="Rules">
                  <Json value={s.constraints} />
                </Row>
              ) : null}
            </dl>
            <StrategyRuns id={s.id} st={st} onAct={onAct} />
          </div>
        </Card>
      ))}

      {d.competitors.length ? (
        <Card sec="competitors" title="Competitors" action={<Refine onClick={() => onAsk("Add a competitor: ")} label="Add" />} pad={false}>
          <div style={{ paddingTop: 4 }}>
            {d.competitors.map((c) => (
              <div className="cx-comp" key={c.id}>
                <h4>
                  {c.name}
                  {c.website ? <a href={c.website} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, "")}</a> : null}
                </h4>
                {c.positioning ? <p className="cx-muted" style={{ fontSize: 13 }}>{c.positioning}</p> : null}
                {has(c.strengths) || has(c.weaknesses) ? (
                  <div className="cx-split">
                    <div>
                      <span className="cx-label">Strong at</span>
                      <Json value={c.strengths} />
                    </div>
                    <div>
                      <span className="cx-label">Weak at</span>
                      <Json value={c.weaknesses} />
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {d.knowledge.length ? (
        <Card sec="knowledge" title="What your agent knows" pad={false}>
          <div style={{ paddingTop: 4 }}>
            {d.knowledge.map((k) => (
              <div className="cx-comp" key={k.id}>
                <h4>
                  {k.topic}
                  {k.source_url ? (
                    <a href={k.source_url} target="_blank" rel="noreferrer">
                      source
                    </a>
                  ) : null}
                </h4>
                <p style={{ fontSize: 13, color: "var(--ink-2)", lineHeight: 1.55 }}>{k.content}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

/** Which audiences a strategy runs on, and the button to launch it on another. */
function StrategyRuns({ id, st, onAct }: { id: string; st: TenantState; onAct: (a: Action) => void }) {
  const on = st.audiences.filter((a) => a.launches.some((l) => l.strategy_id === id));
  return (
    <div className="cx-runs">
      <span className="cx-label">Running on</span>
      <div className="cx-chips" style={{ flex: 1 }}>
        {on.length ? (
          on.map((a) => (
            <button key={a.id} className="cx-chip" onClick={() => onAct({ kind: "launch", strategyId: id, audienceId: a.id })} title="Launch again: only people not yet in outreach are added">
              <UsersIcon style={{ width: 12, height: 12, marginRight: 5 }} />
              {a.name}
            </button>
          ))
        ) : (
          <span className="cx-muted" style={{ fontSize: 12.5 }}>No audience yet</span>
        )}
      </div>
      <button className="cx-btn sm primary" onClick={() => onAct({ kind: "launch", strategyId: id })}>
        <Rocket /> Launch on an audience
      </button>
    </div>
  );
}

/* ================================================================== Outreach */

type OutreachProps = Common & { live: boolean; openId: string | null; setOpenId: (id: string | null) => void; toast: (t: string, tone?: "ok" | "bad") => void; onChanged: () => void };

export function OutreachView({ st, onAct, onAsk, live, openId, setOpenId, toast, onChanged }: OutreachProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [aud, setAud] = useState("");
  const ps = aud ? st.prospects.filter((p) => p.audience_ids?.includes(aud)) : st.prospects;
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, ps.filter((p) => inFilter(p, f.id)).length])) as Record<Filter, number>, [ps]);
  const shown = ps.filter((p) => inFilter(p, filter) && (!q.trim() || `${p.name} ${p.company} ${p.title} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase())));
  const contacted = ps.filter((p) => p.sent > 0).length;
  const replied = ps.filter((p) => p.replies > 0).length;
  const meetings = ps.filter((p) => p.status === "meeting").length;
  const rules = st.instructions?.split("\n").map((x) => x.trim()).filter(Boolean) ?? [];

  return (
    <>
      <div className="cx-pin">
        <section className="cx-card cx-stats">
          {[
            [ps.length, "Prospects"],
            [contacted, "Contacted"],
            [replied, "Replied"],
            [meetings, "Meetings"],
          ].map(([v, l]) => (
            <div className="cx-stat" key={l}>
              <b>{v}</b>
              <span>{l}</span>
            </div>
          ))}
        </section>

        <Card sec="rules" title="Standing rules" action={<button className="cx-btn sm ghost" onClick={() => onAsk("New rule for every prospect: ")}><Plus /> Add</button>}>
          {rules.length ? (
            <ul className="cx-rules-list">
              {rules.map((r, i) => (
                <li key={i}>
                  <CircleCheck />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="cx-muted" style={{ fontSize: 13, lineHeight: 1.55 }}>
              {live ? "Rules you give in chat, like “never mention pricing in a first message”, apply to every prospect's next message. The agent keeps them; this view can't list them yet." : "None yet. Tell your agent in chat, for example “keep notes under 200 characters”."}
            </p>
          )}
        </Card>

        <Card sec="prospects" title="Prospects" action={st.audiences.length ? <button className="cx-btn sm line" onClick={() => onAct({ kind: "launch" })}><Rocket /> Launch on an audience</button> : undefined} pad={false}>
          {st.prospects.length ? (
            <>
              <div className="cx-toolbar" style={{ padding: "10px 16px 10px" }}>
                <div className="cx-seg" role="tablist" aria-label="Filter prospects">
                  {FILTERS.filter((f) => f.id === "all" || counts[f.id] > 0).map((f) => (
                    <button key={f.id} role="tab" aria-selected={filter === f.id} className={filter === f.id ? "on" : ""} onClick={() => setFilter(f.id)}>
                      {filter === f.id ? <motion.span layoutId="cx-seg" className="cx-seg-bg" transition={{ duration: 0.25, ease: EASE }} /> : null}
                      {f.label} <em>{counts[f.id]}</em>
                    </button>
                  ))}
                </div>
                {st.audiences.length ? (
                  <select className="cx-input cx-select" value={aud} onChange={(e) => setAud(e.target.value)} aria-label="Filter by audience">
                    <option value="">All audiences</option>
                    {st.audiences.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                ) : null}
                <label className="cx-search">
                  <Search />
                  <span className="cx-sr">Search prospects</span>
                  <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
              </div>
              <div className="cx-rows" style={{ borderTop: "1px solid var(--line-2)" }}>
                <AnimatePresence initial={false}>
                  {shown.map((p) => (
                    <motion.button key={p.id} layout="position" className="cx-row" onClick={() => setOpenId(p.id)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                      <span className="cx-av">{initials(p.name)}</span>
                      <span className="cx-row-main">
                        <b>
                          {p.name ?? p.email ?? "Unnamed"}
                          {p.flag_level === "action" ? <Flag aria-label="Needs you" /> : null}
                        </b>
                        <span>{[p.title, p.company].filter(Boolean).join(" · ") || p.email}</span>
                      </span>
                      <span className="cx-row-side">
                        <span style={{ display: "flex", gap: 4 }}>
                          {p.paused ? <Pill plain>Paused</Pill> : null}
                          <Pill tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Pill>
                        </span>
                        <small>{p.last_touch ? `${p.sent} sent · ${p.replies} ${p.replies === 1 ? "reply" : "replies"} · ${ago(p.last_touch)}` : p.next_action_at ? `Starts ${ago(p.next_action_at)}` : "Not started"}</small>
                      </span>
                    </motion.button>
                  ))}
                </AnimatePresence>
                {!shown.length ? <p className="cx-muted" style={{ padding: "18px 16px", fontSize: 13 }}>No one matches.</p> : null}
              </div>
            </>
          ) : (
            st.audiences.length ? (
              <Empty icon={<Rocket />} title="Nobody in outreach yet" action={<button className="cx-btn primary sm" onClick={() => onAct({ kind: "launch" })}><Rocket /> Launch a strategy</button>}>
                Your audiences are waiting. Launch a strategy on one and its people enter outreach; your agent plans each person before anything is sent.
              </Empty>
            ) : (
              <Empty icon={<Users />} title="Nobody in outreach yet" action={<button className="cx-btn primary sm" onClick={() => onAct({ kind: "audience" })}><Upload /> Upload an audience</button>}>
                People come in as an audience: an Excel or CSV you name. Then launch a strategy on it.
              </Empty>
            )
          )}
        </Card>
      </div>
      <AnimatePresence>
        {openId ? (
          <ProspectPanel
            key={openId}
            id={openId}
            from={st.audiences.filter((a) => st.prospects.find((p) => p.id === openId)?.audience_ids?.includes(a.id)).map((a) => a.name)}
            onClose={() => setOpenId(null)}
            toast={toast}
            onChanged={onChanged}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}

const TOUCH_ICON = (t: Touch) => (t.channel === "linkedin" ? <LinkedInGlyph /> : t.channel === "email" ? <Mail /> : t.direction === "event" ? <Check /> : <MessageSquare />);

function ProspectPanel({ id, from, onClose, toast, onChanged }: { id: string; from: string[]; onClose: () => void; toast: (t: string, tone?: "ok" | "bad") => void; onChanged: () => void }) {
  const [d, setD] = useState<ProspectDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<ProspectOp | null>(null);

  const load = () =>
    agentApi
      .prospect(id)
      .then((x) => (setD(x), setErr(null)))
      .catch((e: Error) => setErr(e.message));

  useEffect(() => {
    void load();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function op(o: ProspectOp) {
    if (!d) return;
    setBusy(o);
    try {
      await agentApi.op(id, o);
      const first = d.prospect.name?.split(" ")[0] ?? "them";
      toast({ pause: `Paused ${first}`, resume: `Resumed ${first}`, resolve: "Marked as handled", run: `Asked the agent to work on ${first} now` }[o]);
      await load();
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : "That didn't work.", "bad");
    } finally {
      setBusy(null);
    }
  }

  const p = d?.prospect;
  return (
    <motion.aside className="cx-detail" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.32, ease: EASE }} aria-label="Prospect">
      <div className="cx-detail-top">
        <button className="cx-btn ghost sm" onClick={onClose}>
          <ArrowLeft /> All prospects
        </button>
        {p ? (
          <div className="cx-actions" style={{ marginLeft: "auto" }}>
            <button className="cx-btn sm line" onClick={() => op(p.paused ? "resume" : "pause")} disabled={!!busy}>
              {busy === "pause" || busy === "resume" ? <LoaderCircle className="cx-spin" /> : p.paused ? <Play /> : <Pause />}
              {p.paused ? "Resume" : "Pause"}
            </button>
            <button className="cx-btn sm primary" onClick={() => op("run")} disabled={!!busy || p.paused}>
              {busy === "run" ? <LoaderCircle className="cx-spin" /> : <Zap />}
              Work on it now
            </button>
          </div>
        ) : null}
      </div>
      <div className="cx-pbody">
        {err ? (
          <Empty icon={<TriangleAlert />} title="Couldn't load this prospect" action={<button className="cx-btn sm line" onClick={() => void load()}>Try again</button>}>
            {err}
          </Empty>
        ) : !p || !d ? (
          <div className="cx-pin">
            <div className="cx-skel" style={{ height: 56 }} />
            <div className="cx-skel" style={{ height: 120 }} />
            <div className="cx-skel" style={{ height: 220 }} />
          </div>
        ) : (
          <div className="cx-pin">
            <div className="cx-person">
              <span className="cx-av">{initials(p.name)}</span>
              <div>
                <h2>{p.name ?? "Unnamed"}</h2>
                <p>{[p.title, p.company].filter(Boolean).join(" at ")}</p>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Pill tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Pill>
              {p.paused ? <Pill plain>Paused</Pill> : null}
              {p.email ? (
                <a className="cx-chip" href={`mailto:${p.email}`}>
                  <Mail style={{ width: 12, height: 12, marginRight: 5 }} />
                  {p.email}
                </a>
              ) : null}
              {p.linkedin_url ? (
                <a className="cx-chip" href={p.linkedin_url} target="_blank" rel="noreferrer">
                  <span style={{ width: 12, height: 12, marginRight: 5, display: "inline-grid" }}>
                    <LinkedInGlyph />
                  </span>
                  LinkedIn{p.li_state ? ` · ${human(String(p.li_state))}` : ""}
                  <ExternalLink style={{ width: 11, height: 11, marginLeft: 4 }} />
                </a>
              ) : null}
            </div>
            {p.flag_level && p.flag_reason ? (
              <div className={`cx-flag ${p.flag_level === "action" ? "" : p.flag_level}`}>
                {p.flag_level === "action" ? <Flag /> : p.flag_level === "done" ? <CircleCheck /> : <TriangleAlert />}
                <span>{p.flag_reason}</span>
                <button className="cx-btn sm line" style={{ background: "transparent" }} onClick={() => op("resolve")} disabled={!!busy}>
                  {busy === "resolve" ? <LoaderCircle className="cx-spin" /> : <Check />} Handled
                </button>
              </div>
            ) : null}
            <Card title="The agent's plan">
              <div className="cx-kv">
                <p style={{ fontSize: 13.5, lineHeight: 1.55 }}>{p.plan ?? "Not planned yet."}</p>
                <dl className="cx-kv">
                  <Row k="Objective">{p.objective}</Row>
                  {from.length ? <Row k="From">{from.join(", ")}</Row> : null}
                  {p.next_action_at ? <Row k="Next step">{p.paused ? "Paused" : ago(p.next_action_at)}</Row> : null}
                </dl>
              </div>
            </Card>
            <Card title={`Conversation · ${d.touches.length}`}>
              {d.touches.length ? (
                <ol className="cx-tl">
                  {d.touches.map((t, i) => (
                    <motion.li key={String(t.id)} className={`cx-tl-item${t.direction === "in" ? " in" : ""}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.22 }}>
                      <span className="cx-tl-ic">{TOUCH_ICON(t)}</span>
                      <div>
                        <div className="cx-tl-h">
                          <b>{t.direction === "in" ? p.name?.split(" ")[0] ?? "They" : t.direction === "event" ? t.subject ?? "Event" : t.subject ?? "Sent"}</b>
                          <span>{t.direction === "in" ? "replied" : t.direction === "out" ? `via ${t.channel === "linkedin" ? "LinkedIn" : human(t.channel)}` : ""}</span>
                          <span>· {ago(t.created_at)}</span>
                        </div>
                        {t.body ? <div className="cx-tl-body">{t.body}</div> : null}
                      </div>
                    </motion.li>
                  ))}
                </ol>
              ) : (
                <p className="cx-muted" style={{ fontSize: 13 }}>Nothing sent yet.</p>
              )}
            </Card>
          </div>
        )}
      </div>
    </motion.aside>
  );
}

/* ================================================================== Assets */

function Score({ score }: { score: number }) {
  const c = 2 * Math.PI * 19;
  return (
    <span className="cx-score" aria-label={`Scored ${score} out of 10`}>
      <svg viewBox="0 0 44 44">
        <circle cx="22" cy="22" r="19" fill="none" stroke="var(--line)" strokeWidth="3" />
        <motion.circle cx="22" cy="22" r="19" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 10) }} transition={{ duration: 0.8, ease: EASE }} />
      </svg>
      <b>
        {score}
        <small>/10</small>
      </b>
    </span>
  );
}

function AssetItem({ a, requestName }: { a: Asset; requestName?: string }) {
  const ev = a.evaluation ?? {};
  const kb = a.size_bytes ? (a.size_bytes > 1e6 ? `${(a.size_bytes / 1e6).toFixed(1)} MB` : `${Math.round(a.size_bytes / 1000)} KB`) : null;
  return (
    <div className="cx-asset">
      <div className="cx-asset-h">
        <span className="cx-file">
          <FileText />
        </span>
        <span style={{ minWidth: 0 }}>
          <b>{a.filename}</b>
          <span>{[requestName ? `For: ${requestName}` : null, kb, a.created_at ? ago(a.created_at) : null].filter(Boolean).join(" · ")}</span>
        </span>
        {typeof a.score === "number" ? <Score score={a.score} /> : <Pill plain>Not scored</Pill>}
      </div>
      {ev.summary ? <p style={{ fontSize: 13, lineHeight: 1.55, color: "var(--ink-2)" }}>{ev.summary}</p> : null}
      {has(ev.strengths) || has(ev.gaps) ? (
        <div className="cx-split">
          <div>
            <span className="cx-label">Works</span>
            <Json value={ev.strengths} />
          </div>
          <div>
            <span className="cx-label">Missing</span>
            <Json value={ev.gaps} />
          </div>
        </div>
      ) : null}
      {has(ev.suggested_edits) ? (
        <div>
          <span className="cx-label" style={{ display: "block", marginBottom: 4 }}>
            Suggested edits
          </span>
          <Json value={ev.suggested_edits} />
        </div>
      ) : null}
      {has(ev.best_used_for) ? (
        <div>
          <span className="cx-label" style={{ display: "block", marginBottom: 4 }}>
            Best used for
          </span>
          <Json value={ev.best_used_for} chips />
        </div>
      ) : null}
    </div>
  );
}

export function AssetsView({ st, onAct }: Common) {
  const reqs = [...st.data.asset_requests].sort((a, b) => Number(a.status !== "needed") - Number(b.status !== "needed") || a.priority - b.priority);
  const assets = [...st.data.assets].reverse();
  if (!reqs.length && !assets.length)
    return (
      <div className="cx-pin">
        <section className="cx-card">
          <Empty icon={<FileText />} title="No assets yet" action={<button className="cx-btn primary sm" onClick={() => onAct({ kind: "asset", requestId: null })}><Upload /> Upload one</button>}>
            Once the strategy exists your agent asks for what it needs, like a case study or a one-pager, and scores what you upload.
          </Empty>
        </section>
      </div>
    );
  return (
    <div className="cx-pin">
      <Card sec="requests" title="Requested by your agent" action={<button className="cx-btn sm line" onClick={() => onAct({ kind: "asset", requestId: null })}><Upload /> Upload</button>} pad={false}>
        <div style={{ paddingTop: 4 }}>
          {reqs.map((r) => (
            <div className="cx-req" key={r.id} style={r.status !== "needed" ? { opacity: 0.6 } : undefined}>
              <span className={`cx-prio${r.priority === 1 ? " p1" : ""}`}>P{r.priority}</span>
              <span style={{ minWidth: 0 }}>
                <b>
                  {r.name}
                  {r.status === "uploaded" ? <Pill tone="good">Uploaded</Pill> : r.status === "skipped" ? <Pill plain>Skipped</Pill> : null}
                </b>
                {r.why ? <span>{r.why}</span> : null}
              </span>
              {r.status === "needed" ? (
                <button className="cx-btn sm line" onClick={() => onAct({ kind: "asset", requestId: r.id })}>
                  <Upload /> Upload
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>
      </Card>
      {assets.length ? (
        <Card sec="uploaded" title="Uploaded and scored" pad={false}>
          <div style={{ paddingTop: 4 }}>
            {assets.map((a) => (
              <AssetItem key={a.id} a={a} requestName={st.data.asset_requests.find((r) => r.id === a.request_id)?.name} />
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export const TAB_META = {
  plan: { label: "Plan", icon: Gauge },
  strategy: { label: "Strategy", icon: Compass },
  audiences: { label: "Audiences", icon: UsersIcon },
  outreach: { label: "Outreach", icon: Send },
  assets: { label: "Assets", icon: FileText },
} as const;
