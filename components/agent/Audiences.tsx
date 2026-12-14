"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, FileSpreadsheet, Info, LoaderCircle, Mail, Pencil, Rocket, Search, Trash2, Upload, Users, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { agentApi, type TenantState } from "@/lib/agent/client";
import { DEFAULT_OBJECTIVE, FIELDS, objectiveFor } from "@/lib/agent/audiences";
import { STATUS, type Action } from "@/lib/agent/plan";
import type { Audience, AudienceDetail, AudienceMapping, AudiencePreview, LaunchResult } from "@/lib/agent/types";
import { DropZone, EASE, Empty, LinkedInGlyph, Modal, ago, initials } from "./ui";

const people = (n: number) => `${n.toLocaleString()} ${n === 1 ? "person" : "people"}`;

function lastLaunch(a: Audience) {
  return a.launches[a.launches.length - 1] ?? null;
}

/* ================================================================== the tab */

type ViewProps = {
  st: TenantState;
  live: boolean;
  onAct: (a: Action) => void;
  openId: string | null;
  setOpenId: (id: string | null) => void;
  tid: string;
  toast: (t: string, tone?: "ok" | "bad") => void;
  onChanged: () => void;
};

export function AudiencesView({ st, live, onAct, openId, setOpenId, tid, toast, onChanged }: ViewProps) {
  const auds = st.audiences;
  const total = auds.reduce((k, a) => k + a.size, 0);
  return (
    <>
      <div className="cx-pin">
        <section className="cx-card cx-plan-hero" data-sec="audiences">
          <span className="cx-label">Audiences</span>
          <h2>
            The people you reach, <span className="cx-serif">named.</span>
          </h2>
          <p className="cx-muted" style={{ fontSize: 13, lineHeight: 1.55 }}>
            Upload an Excel or CSV of people and give the batch a name. Nobody in it is contacted until you launch a strategy on it, and nobody is ever contacted twice.
          </p>
          <div className="cx-actions">
            <button className="cx-btn primary sm" onClick={() => onAct({ kind: "audience" })}>
              <Upload /> Upload an audience
            </button>
            {auds.length ? (
              <button className="cx-btn line sm" onClick={() => onAct({ kind: "launch" })}>
                <Rocket /> Launch a strategy
              </button>
            ) : null}
            {auds.length ? (
              <span className="cx-muted" style={{ fontSize: 12.5, alignSelf: "center", marginLeft: "auto" }}>
                {auds.length} {auds.length === 1 ? "audience" : "audiences"} · {people(total)}
              </span>
            ) : null}
          </div>
          {live ? (
            <div className="cx-note">
              <Info />
              <span>Lists are kept by this console until gtm-agent stores audiences itself; a server restart forgets the lists. People you launch are handed to the agent and stay in outreach.</span>
            </div>
          ) : null}
        </section>

        {auds.length ? (
          <div className="cx-auds">
            {auds.map((a, i) => (
              <AudienceCard key={a.id} a={a} i={i} onOpen={() => setOpenId(a.id)} onLaunch={() => onAct({ kind: "launch", audienceId: a.id })} />
            ))}
          </div>
        ) : (
          <button className="cx-card cx-aud-empty" onClick={() => onAct({ kind: "audience" })}>
            <span className="cx-empty-ic">
              <FileSpreadsheet />
            </span>
            <b>Upload your first audience</b>
            <span>An Excel or CSV with a row per person: name, company, title, and an email or LinkedIn URL. Every other column is kept for personalising.</span>
          </button>
        )}
      </div>
      <AnimatePresence>
        {openId ? <AudiencePanel key={openId} tid={tid} id={openId} onClose={() => setOpenId(null)} onAct={onAct} toast={toast} onChanged={onChanged} /> : null}
      </AnimatePresence>
    </>
  );
}

function AudienceCard({ a, i, onOpen, onLaunch }: { a: Audience; i: number; onOpen: () => void; onLaunch: () => void }) {
  const last = lastLaunch(a);
  const pct = a.size ? Math.round((a.stats.contacted / a.size) * 100) : 0;
  return (
    <motion.section className="cx-card cx-aud" data-sec={`aud-${a.id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }}>
      <button className="cx-aud-main" onClick={onOpen} aria-label={`Open ${a.name}`}>
        <span className="cx-aud-ic">
          <FileSpreadsheet />
        </span>
        <span className="cx-aud-txt">
          <b>
            {a.name}
            {a.sample ? <span className="cx-tag">Sample</span> : null}
          </b>
          <span>
            {people(a.size)}
            {a.filename ? ` · ${a.filename}` : ""} · {ago(a.created_at)}
          </span>
        </span>
        <span className={`cx-pill ${last ? "good" : "warn"}`}>{last ? "Launched" : "Not launched"}</span>
      </button>
      {last ? (
        <div className="cx-aud-run">
          <div className="cx-bar" aria-hidden="true">
            <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: pct / 100 }} transition={{ duration: 0.7, ease: EASE, delay: 0.1 }} />
          </div>
          <div className="cx-aud-runtxt">
            <span>
              On <b>{last.strategy_name}</b> · {ago(last.at)}
            </span>
            <span className="cx-num">
              {a.stats.contacted} contacted · {a.stats.replied} replied · {a.stats.meetings} {a.stats.meetings === 1 ? "meeting" : "meetings"}
            </span>
          </div>
        </div>
      ) : (
        <div className="cx-aud-run">
          <span className="cx-muted" style={{ fontSize: 12.5 }}>
            {a.stats.enrolled ? `${a.stats.enrolled} of them already in outreach; the rest are waiting.` : "Waiting for a strategy. Nobody has been contacted."}
          </span>
          <button className="cx-btn sm primary" onClick={onLaunch} style={{ marginLeft: "auto" }}>
            <Rocket /> Launch
          </button>
        </div>
      )}
    </motion.section>
  );
}

/* ================================================================== one audience */

function AudiencePanel({ tid, id, onClose, onAct, toast, onChanged }: { tid: string; id: string; onClose: () => void; onAct: (a: Action) => void; toast: (t: string, tone?: "ok" | "bad") => void; onChanged: () => void }) {
  const [d, setD] = useState<AudienceDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () =>
    agentApi
      .audience(tid, id)
      .then((x) => (setD(x), setName(x.name), setErr(null)))
      .catch((e: Error) => setErr(e.message));

  useEffect(() => {
    void load();
    const key = (e: KeyboardEvent) => e.key === "Escape" && !renaming && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (!d || !name.trim() || name.trim() === d.name) return setRenaming(false);
    setBusy(true);
    try {
      await agentApi.renameAudience(tid, id, name.trim());
      toast(`Renamed to “${name.trim()}”`);
      setRenaming(false);
      await load();
      onChanged();
    } catch (e2) {
      toast(e2 instanceof Error ? e2.message : "Couldn't rename it.", "bad");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await agentApi.deleteAudience(tid, id);
      toast(`Deleted “${d?.name}”`);
      onChanged();
      onClose();
    } catch (e2) {
      toast(e2 instanceof Error ? e2.message : "Couldn't delete it.", "bad");
      setBusy(false);
    }
  }

  const shown = useMemo(() => {
    const list = d?.people ?? [];
    const t = q.trim().toLowerCase();
    return (t ? list.filter((p) => `${p.name} ${p.company} ${p.title} ${p.email}`.toLowerCase().includes(t)) : list).slice(0, 200);
  }, [d, q]);

  return (
    <motion.aside className="cx-detail" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.32, ease: EASE }} aria-label="Audience">
      <div className="cx-detail-top">
        <button className="cx-btn ghost sm" onClick={onClose}>
          <ArrowLeft /> All audiences
        </button>
        {d ? (
          <div className="cx-actions" style={{ marginLeft: "auto" }}>
            <button className="cx-btn ghost icon sm" aria-label="Rename" onClick={() => (setRenaming(true), setConfirm(false))}>
              <Pencil />
            </button>
            <button className="cx-btn ghost icon sm" aria-label="Delete" onClick={() => (setConfirm(true), setRenaming(false))}>
              <Trash2 />
            </button>
            <button className="cx-btn sm primary" onClick={() => onAct({ kind: "launch", audienceId: id })}>
              <Rocket /> Launch a strategy
            </button>
          </div>
        ) : null}
      </div>
      <div className="cx-pbody">
        {err ? (
          <Empty icon={<Info />} title="Couldn't load this audience" action={<button className="cx-btn sm line" onClick={() => void load()}>Try again</button>}>
            {err}
          </Empty>
        ) : !d ? (
          <div className="cx-pin">
            <div className="cx-skel" style={{ height: 56 }} />
            <div className="cx-skel" style={{ height: 90 }} />
            <div className="cx-skel" style={{ height: 260 }} />
          </div>
        ) : (
          <div className="cx-pin">
            <AnimatePresence initial={false}>
              {confirm ? (
                <motion.div className="cx-flag" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Trash2 />
                  <span>
                    Delete “{d.name}”? The list goes; anyone already launched from it stays in outreach.
                  </span>
                  <span className="cx-actions">
                    <button className="cx-btn sm ghost" onClick={() => setConfirm(false)}>
                      Keep
                    </button>
                    <button className="cx-btn sm primary" onClick={remove} disabled={busy}>
                      {busy ? <LoaderCircle className="cx-spin" /> : null} Delete
                    </button>
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>
            <div className="cx-person">
              <span className="cx-av">
                <FileSpreadsheet style={{ width: 18, height: 18 }} />
              </span>
              <div style={{ minWidth: 0 }}>
                {renaming ? (
                  <form onSubmit={rename} className="cx-rename">
                    <input className="cx-input" value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Audience name" onKeyDown={(e) => e.key === "Escape" && (setRenaming(false), setName(d.name))} />
                    <button className="cx-btn sm primary" disabled={busy}>
                      <Check /> Save
                    </button>
                  </form>
                ) : (
                  <h2>{d.name}</h2>
                )}
                <p>
                  {people(d.size)}
                  {d.filename ? ` · ${d.filename}` : ""} · uploaded {ago(d.created_at)}
                </p>
              </div>
            </div>
            <section className="cx-card cx-stats">
              {[
                [d.size, "People"],
                [d.stats.enrolled, "In outreach"],
                [d.stats.contacted, "Contacted"],
                [d.stats.replied, "Replied"],
              ].map(([v, l]) => (
                <div className="cx-stat" key={l}>
                  <b>{v}</b>
                  <span>{l}</span>
                </div>
              ))}
            </section>
            <section className="cx-card">
              <div className="cx-card-h">
                <h3>Launches</h3>
              </div>
              <div className="cx-card-b">
                {d.launches.length ? (
                  <ol className="cx-launches">
                    {[...d.launches].reverse().map((l) => (
                      <li key={l.id}>
                        <span className="cx-tl-ic">
                          <Rocket />
                        </span>
                        <span>
                          <b>{l.strategy_name}</b>
                          <span>
                            {ago(l.at)} · {l.enrolled} entered outreach{l.already ? ` · ${l.already} already in it` : ""}
                          </span>
                          <span>Objective: {l.objective}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="cx-muted" style={{ fontSize: 13 }}>
                    Not launched yet. Nobody in this audience has been contacted.
                  </p>
                )}
              </div>
            </section>
            <section className="cx-card">
              <div className="cx-card-h">
                <h3>People</h3>
                <span className="cx-muted" style={{ fontSize: 12, marginLeft: "auto" }}>
                  {shown.length < (q ? shown.length : d.people.length) ? `Showing ${shown.length} of ${d.people.length}` : null}
                </span>
              </div>
              <div style={{ padding: "10px 16px" }}>
                <label className="cx-search">
                  <Search />
                  <span className="cx-sr">Search people</span>
                  <input placeholder="Search name, company, title or email" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
              </div>
              <div className="cx-rows" style={{ borderTop: "1px solid var(--line-2)" }}>
                {shown.map((p, i) => {
                  const body = (
                    <>
                      <span className="cx-av">{initials(p.name)}</span>
                      <span className="cx-row-main">
                        <b>{p.name ?? p.email ?? "Unnamed"}</b>
                        <span>{[p.title, p.company].filter(Boolean).join(" · ") || p.email}</span>
                      </span>
                      <span className="cx-row-side">
                        {p.status ? <span className={`cx-pill ${STATUS[p.status].tone}`}>{STATUS[p.status].label}</span> : <span className="cx-pill plain">Not in outreach</span>}
                        <small className="cx-routes">
                          {p.email ? <Mail aria-label="Has email" /> : null}
                          {p.linkedin_url ? (
                            <span aria-label="Has LinkedIn">
                              <LinkedInGlyph />
                            </span>
                          ) : null}
                        </small>
                      </span>
                    </>
                  );
                  return p.prospect_id ? (
                    <button key={i} className="cx-row" onClick={() => onAct({ kind: "prospect", id: p.prospect_id! })}>
                      {body}
                    </button>
                  ) : (
                    <div key={i} className="cx-row">
                      {body}
                    </div>
                  );
                })}
                {!shown.length ? <p className="cx-muted" style={{ padding: "18px 16px", fontSize: 13 }}>No one matches.</p> : null}
              </div>
            </section>
            {d.columns.length ? (
              <section className="cx-card">
                <div className="cx-card-h">
                  <h3>Columns from the file</h3>
                </div>
                <div className="cx-card-b">
                  <div className="cx-chips">
                    {d.columns.filter(Boolean).map((c, i) => (
                      <span className="cx-chip" key={i}>
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </motion.aside>
  );
}

/* ================================================================== upload */

export function AudienceUploadModal({ open, tid, onClose, onSaved }: { open: boolean; tid: string | null; onClose: () => void; onSaved: (a: Audience) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [pv, setPv] = useState<AudiencePreview | null>(null);
  const [mapping, setMapping] = useState<AudienceMapping>({});
  const [name, setName] = useState("");
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cols, setCols] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setPv(null);
    setMapping({});
    setName("");
    setErr(null);
    setCols(false);
    setReading(false);
    setSaving(false);
  }, [open]);

  async function read(f: File, m: AudienceMapping | null) {
    if (!tid) return;
    const n = ++seq.current;
    setReading(true);
    setErr(null);
    try {
      const p = await agentApi.previewAudience(tid, f, m);
      if (n !== seq.current) return;
      setPv(p);
      setMapping(p.mapping);
      setName((cur) => cur || p.suggestedName);
      if (p.mapping.email === undefined && p.mapping.linkedin_url === undefined) setCols(true);
    } catch (e) {
      if (n !== seq.current) return;
      setErr(e instanceof Error ? e.message : "That file could not be read.");
      setPv(null);
    } finally {
      if (n === seq.current) setReading(false);
    }
  }

  function choose(f: File | null) {
    setFile(f);
    setPv(null);
    setName("");
    if (f) void read(f, null);
  }

  function remap(key: keyof AudienceMapping, v: string) {
    const next = { ...mapping };
    if (v === "") delete next[key];
    else next[key] = Number(v);
    setMapping(next);
    if (file) void read(file, next);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!tid || !file || !pv) return;
    if (!name.trim()) return setErr("Give this audience a name.");
    setSaving(true);
    setErr(null);
    try {
      onSaved(await agentApi.createAudience(tid, file, mapping, name.trim()));
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't save it.");
      setSaving(false);
    }
  }

  const noRoute = pv && pv.mapping.email === undefined && pv.mapping.linkedin_url === undefined;
  return (
    <Modal open={open} onClose={onClose} title="New audience" sub="A named batch of people from a spreadsheet. Nobody in it is contacted until you launch a strategy on it." width={580}>
      <form onSubmit={save} style={{ display: "grid", gap: 14 }} noValidate>
        {!file ? (
          <DropZone accept=".xlsx,.csv" file={null} onFile={choose} title="Drop an Excel or CSV file, or click to choose" hint="A row per person, with an email or LinkedIn URL · .xlsx or .csv · up to 4 MB" />
        ) : (
          <div className="cx-filechip">
            <FileSpreadsheet />
            <span>
              <b>{file.name}</b>
              <span>{reading ? "Reading the sheet…" : pv ? `${pv.rows.toLocaleString()} rows · ${pv.headers.length} columns` : "Couldn't read it"}</span>
            </span>
            <button type="button" className="cx-btn ghost sm" onClick={() => choose(null)}>
              <X /> Change
            </button>
          </div>
        )}

        {file && reading && !pv ? (
          <div className="cx-skel" style={{ height: 160 }} />
        ) : pv ? (
          <motion.div style={{ display: "grid", gap: 14 }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }}>
            <label className="cx-field">
              <span>Name this audience</span>
              <input className="cx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Q1 controllers, conference list" maxLength={80} />
            </label>

            <div className="cx-tally" aria-live="polite">
              <div className="good">
                <b className="cx-num">{pv.reachable.toLocaleString()}</b>
                <span>people in this audience</span>
              </div>
              <div>
                <b className="cx-num">{pv.noRoute.toLocaleString()}</b>
                <span>left out, no email or LinkedIn</span>
              </div>
              <div>
                <b className="cx-num">{pv.dupes.toLocaleString()}</b>
                <span>repeats merged</span>
              </div>
              <div>
                <b className="cx-num">{pv.inOutreach.toLocaleString()}</b>
                <span>already in outreach, left alone</span>
              </div>
            </div>

            <div className="cx-cols">
              <button type="button" className="cx-trace-head" aria-expanded={cols} onClick={() => setCols((c) => !c)} style={{ padding: 0, height: 28 }}>
                <span className="chev" style={{ display: "inline-flex" }}>
                  ›
                </span>
                <span>
                  Columns: {FIELDS.filter((f) => mapping[f.key] !== undefined).map((f) => f.label.toLowerCase()).join(", ") || "none matched"}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {cols ? (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }} style={{ overflow: "hidden" }}>
                    <div className="cx-mapgrid">
                      {FIELDS.map((f) => (
                        <label key={f.key}>
                          <span>{f.label}</span>
                          <select className="cx-input" value={mapping[f.key] ?? ""} onChange={(e) => remap(f.key, e.target.value)}>
                            <option value="">Not in this file</option>
                            {pv.headers.map((h, i) => (
                              <option key={i} value={i}>
                                {h || `Column ${i + 1}`}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                    <p className="cx-muted" style={{ fontSize: 12, marginTop: 8 }}>
                      Every other column is kept with each person for the agent to personalise with.
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {noRoute ? (
              <p className="cx-err">Choose the column with email addresses or LinkedIn URLs: without one, nobody can be reached.</p>
            ) : pv.sample.length ? (
              <div className="cx-sample">
                <span className="cx-label">First {pv.sample.length}</span>
                {pv.sample.map((p, i) => (
                  <div key={i} className="cx-sample-row">
                    <span className="cx-av">{initials(p.name)}</span>
                    <span className="cx-row-main">
                      <b>{p.name ?? p.email}</b>
                      <span>{[p.title, p.company].filter(Boolean).join(" · ") || "—"}</span>
                    </span>
                    <small className="cx-routes">
                      {p.email ? <Mail aria-label="Has email" /> : null}
                      {p.linkedin_url ? (
                        <span aria-label="Has LinkedIn">
                          <LinkedInGlyph />
                        </span>
                      ) : null}
                    </small>
                  </div>
                ))}
              </div>
            ) : null}
          </motion.div>
        ) : null}

        {err ? <p className="cx-err">{err}</p> : null}
        <div className="cx-modal-f">
          <button type="button" className="cx-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="cx-btn primary" disabled={!pv || !pv.reachable || saving || reading || !name.trim()}>
            {saving ? <LoaderCircle className="cx-spin" /> : <Check />} Save {pv?.reachable ? people(pv.reachable) : "audience"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ================================================================== launch */

const OBJECTIVES = [DEFAULT_OBJECTIVE, "Get a reply from the decision maker", "Invite them to our webinar"];

type LaunchProps = {
  open: boolean;
  tid: string | null;
  st: TenantState | null;
  audienceIds: string[];
  strategyId: string | null;
  onClose: () => void;
  onAct: (a: Action) => void;
  onDone: (r: LaunchResult, names: string[]) => void;
};

export function LaunchModal({ open, tid, st, audienceIds, strategyId, onClose, onAct, onDone }: LaunchProps) {
  const strategies = (st?.data.strategies ?? []).filter((s) => s.status !== "archived");
  const auds = st?.audiences ?? [];
  const [sid, setSid] = useState<string>("");
  const [picked, setPicked] = useState<string[]>([]);
  const [goal, setGoal] = useState("");
  const [touched, setTouched] = useState(false);
  const [count, setCount] = useState<LaunchResult | null>(null);
  const [counting, setCounting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const active = strategies.find((s) => s.status === "active") ?? strategies[0];
    const first = strategyId ?? active?.id ?? "";
    setSid(first);
    setPicked(audienceIds.length ? audienceIds : auds.filter((a) => !a.launches.length).slice(0, 1).map((a) => a.id));
    setGoal(objectiveFor(auds, first || null));
    setTouched(false);
    setErr(null);
    setBusy(false);
    setCount(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The dialog's summary is the server's own count: who would enter, who is already in.
  useEffect(() => {
    if (!open || !tid || !sid || !picked.length) {
      setCount(null);
      return;
    }
    let live = true;
    setCounting(true);
    agentApi
      .launch(tid, { strategy_id: sid, audience_ids: picked, objective: goal }, true)
      .then((r) => live && setCount(r))
      .catch((e: Error) => live && setErr(e.message))
      .finally(() => live && setCounting(false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tid, sid, picked.join(",")]);

  async function go(e: FormEvent) {
    e.preventDefault();
    if (!tid || !sid || !picked.length) return;
    if (!goal.trim()) return setErr("Say what outreach should achieve.");
    setBusy(true);
    setErr(null);
    try {
      const r = await agentApi.launch(tid, { strategy_id: sid, audience_ids: picked, objective: goal.trim() });
      onDone(r, auds.filter((a) => picked.includes(a.id)).map((a) => a.name));
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't launch.");
      setBusy(false);
    }
  }

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <Modal open={open} onClose={onClose} title="Launch a strategy" sub="Choose the plan and who it is for. Your agent plans each person before anything is sent." width={560}>
      {!strategies.length ? (
        <Empty
          icon={<Rocket />}
          title="No strategy yet"
          action={
            <button className="cx-btn primary sm" onClick={() => (onClose(), onAct({ kind: "send", text: "Build a go-to-market strategy for our main ICP." }))}>
              Ask your agent for one
            </button>
          }
        >
          A launch runs a strategy on an audience. Your agent writes the strategy first.
        </Empty>
      ) : !auds.length ? (
        <Empty
          icon={<Users />}
          title="No audience yet"
          action={
            <button className="cx-btn primary sm" onClick={() => (onClose(), onAct({ kind: "audience" }))}>
              <Upload /> Upload an audience
            </button>
          }
        >
          Upload a spreadsheet of people and name it. Then launch the strategy on it here.
        </Empty>
      ) : (
        <form onSubmit={go} style={{ display: "grid", gap: 16 }} noValidate>
          <fieldset className="cx-pick">
            <legend>Strategy</legend>
            {strategies.map((s) => (
              <label key={s.id} className={`cx-opt${sid === s.id ? " on" : ""}`}>
                <input
                  type="radio"
                  name="strategy"
                  checked={sid === s.id}
                  onChange={() => {
                    setSid(s.id);
                    // an objective the user has not edited follows the strategy
                    if (!touched) setGoal(objectiveFor(auds, s.id));
                  }}
                />
                <span className="cx-opt-box" aria-hidden="true" />
                <span className="cx-opt-txt">
                  <b>{s.name}</b>
                  {s.motion ? <span>{s.motion}</span> : null}
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className="cx-pick">
            <legend>Audiences</legend>
            {auds.map((a) => {
              const last = lastLaunch(a);
              return (
                <label key={a.id} className={`cx-opt${picked.includes(a.id) ? " on" : ""}`}>
                  <input type="checkbox" checked={picked.includes(a.id)} onChange={() => toggle(a.id)} />
                  <span className="cx-opt-box sq" aria-hidden="true" />
                  <span className="cx-opt-txt">
                    <b>{a.name}</b>
                    <span>
                      {people(a.size)}
                      {a.stats.enrolled ? ` · ${a.stats.enrolled} already in outreach` : ""}
                      {last ? ` · launched ${ago(last.at)}` : ""}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>

          <label className="cx-field">
            <span>Objective</span>
            <textarea className="cx-input" rows={2} style={{ minHeight: 60 }} value={goal} onChange={(e) => (setGoal(e.target.value), setTouched(true))} placeholder="What should outreach achieve with these people?" maxLength={300} />
          </label>
          <div className="cx-chips" style={{ marginTop: -8 }}>
            {OBJECTIVES.map((o) => (
              <button type="button" key={o} className="cx-sug" style={{ height: 26, fontSize: 12 }} onClick={() => (setGoal(o), setTouched(true))}>
                {o}
              </button>
            ))}
          </div>

          <div className={`cx-launch-sum${count && !count.enrolled ? " zero" : ""}`} aria-live="polite">
            <Rocket />
            <span>
              {!picked.length
                ? "Choose at least one audience."
                : counting && !count
                  ? "Counting who would enter outreach…"
                  : count
                    ? count.enrolled
                      ? `${people(count.enrolled)} will enter outreach${count.already ? `. ${count.already} already in it ${count.already === 1 ? "is" : "are"} left alone` : ""}.`
                      : `Everyone in ${picked.length === 1 ? "this audience" : "these audiences"} is already in outreach. Nobody is contacted twice.`
                    : null}
            </span>
          </div>

          {err ? <p className="cx-err">{err}</p> : null}
          <div className="cx-modal-f">
            <button type="button" className="cx-btn ghost" onClick={onClose}>
              Cancel
            </button>
            <button className="cx-btn primary" disabled={busy || !picked.length || !sid || !count?.enrolled || !goal.trim()}>
              {busy ? <LoaderCircle className="cx-spin" /> : <Rocket />} {count?.enrolled ? `Launch to ${people(count.enrolled)}` : "Launch"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
