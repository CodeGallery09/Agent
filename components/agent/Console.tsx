"use client";

import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "framer-motion";
import { Info, LoaderCircle, LogOut, Menu, PanelRightClose, PanelRightOpen, Plus, Settings, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { agentApi, type TenantState } from "@/lib/agent/client";
import { artifactsOf, type View } from "@/lib/agent/steps";
import { awaitingQuestion, neededAssets, suggestions, type Action } from "@/lib/agent/plan";
import type { Tenant } from "@/lib/agent/types";
import { Composer, Hello, Message, Pending, type UIMsg } from "./Chat";
import { AssetsView, OutreachView, PlanView, StrategyView, TAB_META } from "./Panel";
import { Brand, DropZone, EASE, Modal, Toasts, initials, useToasts } from "./ui";

type Props = { email: string; mode: "live" | "demo"; host: string | null };
type ModalState = null | { kind: "company" } | { kind: "import" } | { kind: "asset"; requestId: string | null } | { kind: "settings" };

const TABS: View[] = ["plan", "strategy", "outreach", "assets"];
const LAST = "fp_agent_company";
const mid = () => Math.random().toString(36).slice(2, 10);
const site = (w: string | null) => (w ? w.replace(/^https?:\/\//, "").replace(/\/$/, "") : null);
const NARROW = "(max-width: 1180px)";
const narrow = () => typeof window !== "undefined" && window.matchMedia(NARROW).matches;

/** Whether the panel is an overlay (below 1180px) rather than a column; follows resizes. */
function useNarrow() {
  const [n, setN] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const on = () => setN(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return n;
}

export function Console({ email, mode, host }: Props) {
  const live = mode === "live";
  const [tenants, setTenants] = useState<Tenant[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [tid, setTid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<UIMsg[] | null>(null);
  const [st, setSt] = useState<TenantState | null>(null);
  const [pending, setPending] = useState<{ text: string; at: number } | null>(null);
  const [tab, setTab] = useState<View>("plan");
  const [panel, setPanel] = useState(true);
  const [sideOpen, setSideOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<View>>(new Set());
  const [pulse, setPulse] = useState(0);
  const [focusSec, setFocusSec] = useState<{ sec: string; n: number } | null>(null);
  const { toasts, push } = useToasts();
  const isNarrow = useNarrow();

  const tidRef = useRef<string | null>(null);
  const firstMsg = useRef<{ tid: string; text: string } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pbody = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  const tenant = tenants?.find((t) => t.id === tid) ?? null;

  /* ---------------------------------------------------------------- loading */

  useEffect(() => {
    if (narrow()) setPanel(false);
    agentApi
      .tenants()
      .then((ts) => {
        setTenants(ts);
        let last: string | null = null;
        try {
          last = localStorage.getItem(LAST);
        } catch {
          /* storage blocked */
        }
        const pick = ts.find((t) => t.id === last) ?? ts[0];
        if (pick) setTid(pick.id);
        else setModal({ kind: "company" });
      })
      .catch((e: Error) => setLoadErr(e.message));
  }, []);

  const refresh = useCallback(async (id = tidRef.current) => {
    if (!id) return;
    try {
      const s = await agentApi.state(id);
      if (tidRef.current === id) setSt(s);
    } catch (e) {
      if (tidRef.current === id) push(e instanceof Error ? e.message : "Couldn't load the plan.", "bad");
    }
  }, [push]);

  useEffect(() => {
    tidRef.current = tid;
    if (!tid) return;
    try {
      localStorage.setItem(LAST, tid);
    } catch {
      /* storage blocked */
    }
    setMsgs(null);
    setSt(null);
    setOpenId(null);
    setFresh(new Set());
    agentApi
      .history(tid)
      .then((h) => {
        if (tidRef.current !== tid) return;
        setMsgs(h.map((m) => ({ ...m, id: mid() })));
        requestAnimationFrame(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "auto" }));
        const f = firstMsg.current;
        if (f && f.tid === tid) {
          firstMsg.current = null;
          void sendTo(tid, f.text, []);
        }
      })
      .catch((e: Error) => tidRef.current === tid && (setMsgs([]), push(e.message, "bad")));
    void refresh(tid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tid]);

  useEffect(() => {
    const el = scroller.current;
    if (el) requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }));
  }, [msgs?.length, pending]);

  /* ---------------------------------------------------------------- chat */

  async function sendTo(id: string, text: string, base: UIMsg[] | null) {
    const at = Date.now();
    const user: UIMsg = { id: mid(), role: "user", content: text, tools: null, created_at: new Date(at).toISOString(), fresh: true };
    setMsgs([...(base ?? []), user]);
    setPending({ text, at });
    try {
      const r = await agentApi.chat(id, text);
      if (tidRef.current !== id) return;
      setMsgs((m) => [...(m ?? []), { id: mid(), role: "assistant", content: r.reply, tools: r.tools, created_at: new Date().toISOString(), fresh: true, ms: Date.now() - at }]);
      const arts = artifactsOf(r.tools);
      await refresh(id);
      if (arts.length) {
        const views = new Set(arts.map((a) => a.view));
        setFresh((f) => new Set([...f, ...views]));
        if (!narrow()) {
          setPanel(true);
          setTab(arts[0].view);
          setFresh((f) => {
            const n = new Set(f);
            n.delete(arts[0].view);
            return n;
          });
          setPulse((p) => p + 1);
          setFocusSec({ sec: arts[0].section, n: Date.now() });
        }
      }
    } catch (e) {
      if (tidRef.current !== id) return;
      setMsgs((m) => [...(m ?? []), { id: mid(), role: "assistant", content: "", tools: null, created_at: new Date().toISOString(), error: e instanceof Error ? e.message : "The agent didn't answer.", retry: text }]);
    } finally {
      if (tidRef.current === id) setPending(null);
    }
  }

  const send = (text: string) => {
    const t = text.trim();
    if (!tid || !t || pending) return;
    setDraft("");
    void sendTo(tid, t, msgs);
  };

  const retry = (text: string) => {
    if (!tid || pending) return;
    // drop the failed exchange, then resend
    const m = [...(msgs ?? [])];
    if (m.at(-1)?.error) m.pop();
    if (m.at(-1)?.role === "user" && m.at(-1)?.content === text) m.pop();
    void sendTo(tid, text, m);
  };

  const ask = (text: string) => {
    setDraft(text);
    if (narrow()) setPanel(false);
    requestAnimationFrame(() => {
      const t = input.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(text.length, text.length);
    });
  };

  const openView = (v: View, sec?: string) => {
    if (v !== tab) setPulse((p) => p + 1);
    setTab(v);
    setPanel(true);
    if (sec) setFocusSec({ sec, n: Date.now() });
    setFresh((f) => {
      const n = new Set(f);
      n.delete(v);
      return n;
    });
  };

  const focusInput = () => {
    if (narrow()) setPanel(false);
    requestAnimationFrame(() => input.current?.focus());
  };

  const act = (a: Action) => {
    if (a.kind === "send") return send(a.text);
    if (a.kind === "focus") return focusInput();
    if (a.kind === "import") return setModal({ kind: "import" });
    if (a.kind === "asset") return setModal({ kind: "asset", requestId: a.requestId });
    openView("outreach");
    setOpenId(a.id);
  };

  // Bring the block a turn changed into view, and mark it: the chat steers, the panel shows it.
  useEffect(() => {
    if (!focusSec) return;
    const t = setTimeout(() => {
      const body = pbody.current;
      const el = body?.querySelector<HTMLElement>(`[data-sec="${focusSec.sec}"]`);
      if (!body || !el) return;
      const top = el.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 16;
      body.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
      setTimeout(() => el.classList.remove("flash"), 1500);
    }, 380);
    return () => clearTimeout(t);
  }, [focusSec, st]);

  // "/" focuses the composer from anywhere outside a field.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.closest("input, textarea, select, [contenteditable=true]") || t.closest('[role="dialog"]'))) return;
      e.preventDefault();
      focusInput();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  /* ---------------------------------------------------------------- derived */

  const lastReply = useMemo(() => [...(msgs ?? [])].reverse().find((m) => m.role === "assistant" && !m.error)?.content ?? null, [msgs]);
  const sugs = useMemo(() => suggestions(st?.data ?? null, st?.prospects ?? [], lastReply), [st, lastReply]);
  const awaiting = pending ? null : awaitingQuestion(lastReply);
  const flagged = st?.prospects.filter((p) => p.flag_level === "action").length ?? 0;
  const owed = st ? neededAssets(st.data).filter((a) => a.priority === 1).length : 0;

  async function signOut() {
    try {
      await agentApi.signOut();
    } finally {
      window.location.assign("/signin");
    }
  }

  /* ---------------------------------------------------------------- render */

  const panelBody = st && tenant ? (
    tab === "plan" ? (
      <PlanView st={st} tenant={tenant} onAct={act} onAsk={ask} onView={openView} awaiting={awaiting} busy={!!pending} />
    ) : tab === "strategy" ? (
      <StrategyView st={st} tenant={tenant} onAct={act} onAsk={ask} onView={openView} />
    ) : tab === "outreach" ? (
      <OutreachView st={st} tenant={tenant} onAct={act} onAsk={ask} onView={openView} live={live} openId={openId} setOpenId={setOpenId} toast={push} onChanged={() => void refresh()} />
    ) : (
      <AssetsView st={st} tenant={tenant} onAct={act} onAsk={ask} onView={openView} />
    )
  ) : (
    <div className="cx-pin">
      <div className="cx-skel" style={{ height: 120 }} />
      <div className="cx-skel" style={{ height: 72 }} />
      <div className="cx-skel" style={{ height: 260 }} />
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={`cx${panel ? "" : " no-panel"}${sideOpen ? " side-open" : ""}`}>
        {/* ------------------------------------------------ sidebar */}
        <aside className="cx-side" aria-label="Companies">
          <Brand tag={live ? undefined : "Demo"} />
          <button className="cx-btn line block cx-side-new" style={{ width: "auto" }} onClick={() => (setModal({ kind: "company" }), setSideOpen(false))}>
            <Plus /> New company
          </button>
          <div className="cx-side-sec cx-label">Companies</div>
          <nav className="cx-cos">
            <LayoutGroup id="cos">
              {tenants === null ? (
                [0, 1].map((i) => <div key={i} className="cx-skel" style={{ height: 36, margin: "2px 0" }} />)
              ) : (
                tenants.map((t) => (
                  <button key={t.id} className={`cx-co${t.id === tid ? " on" : ""}`} onClick={() => (setTid(t.id), setSideOpen(false))} aria-current={t.id === tid ? "page" : undefined}>
                    {t.id === tid ? <motion.span layoutId="cx-co" className="cx-co-bg" transition={{ duration: 0.28, ease: EASE }} /> : null}
                    <span className="cx-co-ini">{initials(t.name)}</span>
                    <span className="cx-co-name">{t.name}</span>
                    {t.sample ? <span className="cx-tag">Sample</span> : null}
                  </button>
                ))
              )}
            </LayoutGroup>
          </nav>
          <div className="cx-side-foot">
            <div className="cx-mode">
              <span className={`cx-dot ${live ? "live" : "demo"}`} />
              <span>
                <b>{live ? "Live agent" : "Demo mode"}</b>
                {live ? `Connected to ${host}` : "A scripted agent on sample data. Nothing is sent."}
              </span>
            </div>
            <div className="cx-me">
              <span className="cx-me-av">{email[0]?.toUpperCase()}</span>
              <span className="cx-me-mail">{email}</span>
              <button className="cx-btn ghost icon sm" aria-label="Settings" onClick={() => setModal({ kind: "settings" })}>
                <Settings />
              </button>
              <button className="cx-btn ghost icon sm" aria-label="Sign out" onClick={signOut}>
                <LogOut />
              </button>
            </div>
          </div>
        </aside>
        {sideOpen ? <div className="cx-side-scrim" onClick={() => setSideOpen(false)} /> : null}

        {/* ------------------------------------------------ chat */}
        <main className="cx-main" id="main">
          <header className="cx-top">
            <button className="cx-btn ghost icon cx-menu-btn" aria-label="Companies" onClick={() => setSideOpen(true)}>
              <Menu />
            </button>
            {tenant ? (
              <div className="cx-top-title">
                <span>{tenant.name}</span>
                {tenant.sample ? <span className="cx-tag">Sample</span> : null}
                {site(tenant.website) ? <span className="cx-top-site">{site(tenant.website)}</span> : null}
              </div>
            ) : (
              <div className="cx-top-title">
                <span>{tenants?.length === 0 ? "Welcome" : ""}</span>
              </div>
            )}
            <div className="cx-top-act">
              {tenant ? (
                <button className="cx-btn ghost sm" onClick={() => setPanel((p) => !p)} aria-pressed={panel} aria-label={panel ? "Hide the plan" : "Show the plan"}>
                  {panel ? <PanelRightClose /> : <PanelRightOpen />}
                  <span>{panel ? "Hide plan" : "Plan"}</span>
                  {!panel && (flagged || fresh.size) ? <span className="cx-tab-n">{flagged || "•"}</span> : null}
                </button>
              ) : null}
            </div>
          </header>

          <div className="cx-scroll" ref={scroller}>
            {loadErr ? (
              <div className="cx-hello">
                <h1>Couldn&apos;t reach the agent.</h1>
                <p>{loadErr}</p>
                <button className="cx-btn primary" onClick={() => window.location.reload()}>
                  Try again
                </button>
              </div>
            ) : tenants?.length === 0 ? (
              <div className="cx-hello">
                <h1>
                  Add your first <span className="cx-serif">company.</span>
                </h1>
                <p>Name and website are enough. Your agent researches the rest and builds the plan with you.</p>
                <button className="cx-btn primary lg" onClick={() => setModal({ kind: "company" })}>
                  <Plus /> New company
                </button>
              </div>
            ) : msgs === null ? (
              <div className="cx-thread">
                <div className="cx-skel" style={{ height: 40, width: "60%", justifySelf: "end", borderRadius: 18 }} />
                <div className="cx-skel" style={{ height: 120 }} />
              </div>
            ) : msgs.length === 0 && !pending && tenant ? (
              <Hello name={tenant.name} onAct={act} />
            ) : (
              <div className="cx-thread">
                {msgs.map((m) => (
                  <Message key={m.id} m={m} onOpen={openView} onRetry={retry} />
                ))}
                <AnimatePresence>{pending ? <Pending key="p" text={pending.text} at={pending.at} live={live} /> : null}</AnimatePresence>
              </div>
            )}
          </div>

          {tenant ? (
            <Composer
              ref={input}
              value={draft}
              onChange={setDraft}
              onSend={() => send(draft)}
              busy={!!pending}
              suggestions={msgs && msgs.length ? sugs : []}
              onAct={act}
              onAttach={(k) => setModal(k === "import" ? { kind: "import" } : { kind: "asset", requestId: null })}
              note={live ? "Your agent can make mistakes. It shows every step it takes, so check what matters." : "Demo mode: a scripted agent on sample data. Nothing is sent to anyone."}
            />
          ) : null}
        </main>

        {/* ------------------------------------------------ panel */}
        {panel && isNarrow ? <div className="cx-panel-scrim" onClick={() => setPanel(false)} /> : null}
        <aside className="cx-panel" aria-label="Growth plan" aria-hidden={!panel}>
          <div className="cx-tabs" role="tablist">
            {TABS.map((v) => {
              const M = TAB_META[v];
              const Icon = M.icon;
              const badge = v === "outreach" ? flagged : v === "assets" ? owed : 0;
              return (
                <button key={v} role="tab" aria-selected={tab === v} className={`cx-tab${tab === v ? " on" : ""}`} onClick={() => openView(v)}>
                  {tab === v ? <motion.span layoutId="cx-tab" className="cx-tab-bg" transition={{ duration: 0.28, ease: EASE }} /> : null}
                  <Icon />
                  <span className="t">{M.label}</span>
                  {badge ? <span className="cx-tab-n">{badge}</span> : null}
                  {fresh.has(v) && tab !== v ? <span className="cx-tab-dot" aria-label="Updated" /> : null}
                </button>
              );
            })}
            <div className="cx-tabs-end">
              <button className="cx-btn ghost icon sm cx-panel-close" aria-label="Close the plan" onClick={() => setPanel(false)}>
                <X />
              </button>
            </div>
          </div>
          <div className="cx-pbody" style={{ position: "relative" }} ref={pbody}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={`${tab}:${tid}:${pulse}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.22, ease: EASE }}>
                {panelBody}
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>

        <CompanyModal
          open={modal?.kind === "company"}
          canClose={!!tenants?.length}
          onClose={() => setModal(null)}
          onCreated={(t, first) => {
            setTenants((ts) => [t, ...(ts ?? [])]);
            firstMsg.current = { tid: t.id, text: first };
            setModal(null);
            setTab("plan");
            setTid(t.id);
          }}
        />
        <ImportModal
          open={modal?.kind === "import"}
          tid={tid}
          onClose={() => setModal(null)}
          onDone={async (text) => {
            setModal(null);
            push(text);
            await refresh();
            openView("outreach");
          }}
        />
        <AssetModal
          open={modal?.kind === "asset"}
          tid={tid}
          requestId={modal?.kind === "asset" ? modal.requestId : null}
          requests={st ? neededAssets(st.data) : []}
          live={live}
          onClose={() => setModal(null)}
          onDone={async (text) => {
            setModal(null);
            push(text);
            await refresh();
            openView("assets");
          }}
        />
        <Modal open={modal?.kind === "settings"} onClose={() => setModal(null)} title="Settings" sub="Where this console's agent runs, and your account.">
          <div className="cx-note">
            <Info />
            {live ? (
              <span>
                Connected to the gtm-agent server at <b>{host}</b>. Chat, research, scoring and outreach all run there.
              </span>
            ) : (
              <span>
                Demo mode. Set <code>GTM_AGENT_URL</code> (and <code>GTM_AGENT_PASSWORD</code> if the server has one) to connect the live gtm-agent. Until then a scripted agent answers on sample data, and nothing is sent.
              </span>
            )}
          </div>
          {tenant ? (
            <dl className="cx-kv">
              <div className="cx-kv-row">
                <dt>Company</dt>
                <dd>{tenant.name}</dd>
              </div>
              <div className="cx-kv-row">
                <dt>Website</dt>
                <dd>{site(tenant.website) ?? "—"}</dd>
              </div>
              <div className="cx-kv-row">
                <dt>Signed in as</dt>
                <dd>{email}</dd>
              </div>
            </dl>
          ) : null}
          <div className="cx-modal-f">
            <button className="cx-btn line" onClick={signOut}>
              <LogOut /> Sign out
            </button>
          </div>
        </Modal>
        <Toasts toasts={toasts} />
      </div>
    </MotionConfig>
  );
}

/* ================================================================== modals */

function CompanyModal({ open, canClose, onClose, onCreated }: { open: boolean; canClose: boolean; onClose: () => void; onCreated: (t: Tenant, firstMessage: string) => void }) {
  const [name, setName] = useState("");
  const [web, setWeb] = useState("");
  const [sell, setSell] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setName("");
    setWeb("");
    setSell("");
    setErr(null);
    setBusy(false);
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErr("Give the company a name.");
    setBusy(true);
    setErr(null);
    try {
      const w = web.trim() ? (/^https?:\/\//i.test(web.trim()) ? web.trim() : `https://${web.trim()}`) : "";
      const t = await agentApi.createTenant(name.trim(), w);
      const s = sell.trim().replace(/\.$/, "");
      onCreated(t, `Research ${site(w) ?? name.trim()} and build our go-to-market plan.${s ? ` We sell ${s.charAt(0).toLowerCase()}${s.slice(1)}.` : ""}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't create it.");
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={canClose ? onClose : () => undefined} title="New company" sub="Your agent starts by researching it, then builds the plan with you in chat.">
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }} noValidate>
        <label className="cx-field">
          <span>Company name</span>
          <input className="cx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme" />
        </label>
        <label className="cx-field">
          <span>Website</span>
          <input className="cx-input" value={web} onChange={(e) => setWeb(e.target.value)} placeholder="acme.com" inputMode="url" />
        </label>
        <label className="cx-field">
          <span>
            What do you sell? <span className="cx-muted" style={{ fontWeight: 400 }}>Optional</span>
          </span>
          <input className="cx-input" value={sell} onChange={(e) => setSell(e.target.value)} placeholder="Payroll software for restaurants" />
        </label>
        {err ? <p className="cx-err">{err}</p> : null}
        <div className="cx-modal-f">
          {canClose ? (
            <button type="button" className="cx-btn ghost" onClick={onClose}>
              Cancel
            </button>
          ) : null}
          <button className="cx-btn primary" disabled={busy}>
            {busy ? <LoaderCircle className="cx-spin" /> : <Sparkles />} Create and research
          </button>
        </div>
      </form>
    </Modal>
  );
}

const OBJECTIVES = ["Book a 20-minute intro call", "Get a reply from the decision maker", "Invite them to our webinar"];

function ImportModal({ open, tid, onClose, onDone }: { open: boolean; tid: string | null; onClose: () => void; onDone: (text: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setFile(null);
    setGoal("");
    setErr(null);
    setBusy(false);
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tid) return;
    if (!file) return setErr("Choose a CSV first.");
    if (!goal.trim()) return setErr("Say what outreach should achieve.");
    setBusy(true);
    setErr(null);
    try {
      const r = await agentApi.importProspects(tid, file, goal.trim());
      onDone(
        [`Added ${r.added} ${r.added === 1 ? "prospect" : "prospects"}`, r.duplicates ? `${r.duplicates} already there` : null, r.skipped.length ? `${r.skipped.length} skipped (no email or LinkedIn)` : null]
          .filter(Boolean)
          .join(" · "),
      );
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't import that file.");
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add prospects" sub="Your agent plans each person against the objective before anything is sent.">
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }} noValidate>
        <DropZone accept=".csv,text/csv" file={file} onFile={setFile} title="Drop a CSV or click to choose" hint="Columns: name, company, title, email, linkedin_url" />
        <label className="cx-field">
          <span>Objective</span>
          <textarea className="cx-input" rows={2} style={{ minHeight: 64 }} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="What should outreach achieve with these people?" />
        </label>
        <div className="cx-chips" style={{ marginTop: -6 }}>
          {OBJECTIVES.map((o) => (
            <button type="button" key={o} className="cx-sug" style={{ height: 26, fontSize: 12 }} onClick={() => setGoal(o)}>
              {o}
            </button>
          ))}
        </div>
        {err ? <p className="cx-err">{err}</p> : null}
        <div className="cx-modal-f">
          <button type="button" className="cx-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="cx-btn primary" disabled={busy}>
            {busy ? <LoaderCircle className="cx-spin" /> : null} Add prospects
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AssetModal({ open, tid, requestId, requests, live, onClose, onDone }: { open: boolean; tid: string | null; requestId: string | null; requests: { id: string; name: string; priority: number }[]; live: boolean; onClose: () => void; onDone: (text: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [req, setReq] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setFile(null);
    setReq(requestId ?? "");
    setErr(null);
    setBusy(false);
  }, [open, requestId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tid) return;
    if (!file) return setErr("Choose a file first.");
    setBusy(true);
    setErr(null);
    try {
      const a = await agentApi.uploadAsset(tid, file, req || null);
      onDone(typeof a.score === "number" ? `${a.filename} scored ${a.score}/10` : `${a.filename} uploaded`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't upload that file.");
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Share an asset" sub={live ? "Your agent reads it, scores it out of 10 and says where it fits in outreach." : "In demo mode the file is stored but not read or scored."}>
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }} noValidate>
        {requests.length ? (
          <label className="cx-field">
            <span>For</span>
            <select className="cx-input" value={req} onChange={(e) => setReq(e.target.value)}>
              <option value="">Not for a specific request</option>
              {requests.map((r) => (
                <option key={r.id} value={r.id}>
                  P{r.priority} · {r.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <DropZone accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.doc,.docx,.ppt,.pptx" file={file} onFile={setFile} title="Drop a file or click to choose" hint="PDF, image, slides or a document, up to 4 MB" />
        {err ? <p className="cx-err">{err}</p> : null}
        <div className="cx-modal-f">
          <button type="button" className="cx-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="cx-btn primary" disabled={busy}>
            {busy ? <LoaderCircle className="cx-spin" /> : null} {busy && live ? "Scoring" : "Upload"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
