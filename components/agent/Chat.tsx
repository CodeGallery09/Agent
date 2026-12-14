"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  Building2,
  ChartColumn,
  ChevronRight,
  Compass,
  Database,
  FileText,
  FileUp,
  Gauge,
  Globe,
  Paperclip,
  Rocket,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Target,
  Telescope,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { artifactsOf, describeStep, toBlocks, type StepKind, type View } from "@/lib/agent/steps";
import type { Action, Suggestion } from "@/lib/agent/plan";
import type { ToolCall } from "@/lib/agent/types";
import { EASE, PathGlyph } from "./ui";

export type UIMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools: ToolCall[] | null;
  created_at: string;
  /** Arrived in this session: its steps replay and it is not collapsed. */
  fresh?: boolean;
  /** How long the turn took, measured here (the API does not report it). */
  ms?: number;
  error?: string;
  retry?: string;
};

const STEP_ICON: Record<StepKind, typeof Search> = {
  search: Search,
  web: Globe,
  enrich: Building2,
  read: Database,
  save: Save,
  remove: Trash2,
  outreach: Send,
  metric: ChartColumn,
  other: Zap,
};
const VIEW_ICON: Record<View, typeof Search> = { plan: Gauge, strategy: Compass, audiences: Users, outreach: Send, assets: FileText };

const secs = (ms: number) => (ms < 10_000 ? `${(ms / 1000).toFixed(1)}s` : ms < 120_000 ? `${Math.round(ms / 1000)}s` : `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`);

function Trace({ tools, fresh, ms }: { tools: ToolCall[]; fresh?: boolean; ms?: number }) {
  const [open, setOpen] = useState(!!fresh);
  const steps = tools.map(describeStep);
  const errs = steps.filter((s) => s.error).length;
  const reduce = useReducedMotion();
  return (
    <div className="cx-trace">
      <button className="cx-trace-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <ChevronRight className="chev" />
        <span>
          {ms ? `Worked for ${secs(ms)} · ` : ""}
          {steps.length} {steps.length === 1 ? "step" : "steps"}
          {errs ? ` · ${errs} failed` : ""}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: EASE }} style={{ overflow: "hidden" }}>
            <ol className="cx-trace-list">
              {steps.map((s, i) => {
                const Icon = STEP_ICON[s.kind];
                return (
                  <motion.li
                    key={i}
                    className={`cx-step${s.error ? " err" : ""}`}
                    initial={fresh && !reduce ? { opacity: 0, x: -6 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: fresh ? i * 0.07 : 0, duration: 0.22, ease: EASE }}
                  >
                    <span className="cx-step-ic">
                      <Icon />
                    </span>
                    <span className="cx-step-t">
                      {s.label}
                      {s.error ? " (failed)" : ""}
                      {s.detail ? <span className="cx-step-d">{s.detail}</span> : null}
                    </span>
                  </motion.li>
                );
              })}
            </ol>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <div className="cx-prose">
      {toBlocks(text).map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i}>
            {b.items.map((it, j) => (
              <li key={j}>{it}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

export function Message({ m, onOpen, onRetry }: { m: UIMsg; onOpen: (v: View, section?: string) => void; onRetry: (text: string) => void }) {
  const reduce = useReducedMotion();
  const enter = m.fresh && !reduce ? { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.28, ease: EASE } } : {};
  if (m.role === "user")
    return (
      <motion.div className="cx-msg-user" {...enter}>
        {m.content}
      </motion.div>
    );
  const tools = m.tools ?? [];
  const arts = artifactsOf(tools);
  const textDelay = m.fresh && !reduce && tools.length ? Math.min(tools.length * 0.07 + 0.12, 0.9) : 0;
  return (
    <motion.div className="cx-msg-ai" {...enter}>
      <span className="cx-ai-av" aria-hidden="true">
        <PathGlyph />
      </span>
      <div className="cx-ai-body">
        {tools.length ? <Trace tools={tools} fresh={m.fresh} ms={m.ms} /> : null}
        {m.error ? (
          <div className="cx-msg-err" role="alert">
            <span>{m.error}</span>
            {m.retry ? (
              <button className="cx-btn sm line" onClick={() => onRetry(m.retry!)}>
                <RotateCcw /> Try again
              </button>
            ) : null}
          </div>
        ) : (
          <motion.div initial={textDelay ? { opacity: 0, y: 4 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: textDelay, duration: 0.3, ease: EASE }}>
            <Prose text={m.content} />
          </motion.div>
        )}
        {arts.length ? (
          <motion.div className="cx-arts" initial={textDelay ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: textDelay + 0.15 }}>
            {arts.map((a) => {
              const Icon = VIEW_ICON[a.view];
              return (
                <button key={a.label} className="cx-art" onClick={() => onOpen(a.view, a.section)}>
                  <Icon /> {a.label}
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </div>
    </motion.div>
  );
}

const HINTS: [RegExp, string[]][] = [
  [/research|website|site|build|plan/i, ["Searching the web", "Reading the site", "Mapping competitors", "Drafting the ICP", "Writing the strategy", "Choosing the assets it needs"]],
  [/outreach|going|repl|status|need|pipeline|focus/i, ["Reading live outreach", "Counting replies", "Checking who needs you"]],
  [/icp|persona|audience|target/i, ["Reading the ICP", "Weighing the personas", "Updating the audience"]],
  [/strategy|channel|funnel|messag/i, ["Reading the strategy", "Checking the funnel math", "Rewriting the plan"]],
  [/track|metric|card|dashboard/i, ["Writing the metric", "Checking it against the data"]],
];

export function Pending({ text, at, live }: { text: string; at: number; live: boolean }) {
  const hints = HINTS.find(([re]) => re.test(text))?.[1] ?? ["Reading the plan", "Thinking it through", "Writing"];
  const [now, setNow] = useState(at);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const el = now - at;
  const hint = hints[Math.min(Math.floor(el / 2200), hints.length - 1)];
  return (
    <motion.div className="cx-pending" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.24, ease: EASE }} role="status" aria-live="polite">
      <span className="cx-ai-av" aria-hidden="true">
        <PathGlyph />
      </span>
      <div className="cx-think">
        <AnimatePresence mode="wait">
          <motion.span key={hint} className="cx-shimmer" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}>
            {hint}…
          </motion.span>
        </AnimatePresence>
        <small className="cx-num">{Math.floor(el / 1000)}s</small>
      </div>
      {live && el > 20_000 ? <p className="cx-think-note">Live runs research and write as they go. This can take a few minutes; the plan on the right stays usable.</p> : null}
    </motion.div>
  );
}

export function Hello({ name, onAct }: { name: string; onAct: (a: Action) => void }) {
  const starts: { icon: ReactNode; title: string; sub: string; action: Action }[] = [
    { icon: <Telescope />, title: "Research the company", sub: "Profile, competitors and the facts it will use", action: { kind: "send", text: `Research ${name} and build our go-to-market plan.` } },
    { icon: <Target />, title: "Define who to reach", sub: "ICPs, personas, and what triggers a purchase", action: { kind: "send", text: "Define our ICP and the personas we should target." } },
    { icon: <Users />, title: "Upload an audience", sub: "An Excel or CSV of people. Name it; launch a strategy on it later", action: { kind: "audience" } },
    { icon: <FileUp />, title: "Share an asset", sub: "A deck or case study for the agent to score", action: { kind: "asset", requestId: null } },
  ];
  return (
    <div className="cx-hello">
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        Let&apos;s grow <span className="cx-serif">{name}</span>.
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12, duration: 0.4 }}>
        Tell your agent what you&apos;re after. It researches, plans and runs outreach, and shows its work on the right.
      </motion.p>
      <div className="cx-starts">
        {starts.map((s, i) => (
          <motion.button key={s.title} className="cx-start" onClick={() => onAct(s.action)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 + i * 0.05, duration: 0.4, ease: EASE }}>
            <span className="cx-start-ic">{s.icon}</span>
            <span>
              <b>{s.title}</b>
              <span>{s.sub}</span>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

type ComposerProps = {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  busy: boolean;
  suggestions: Suggestion[];
  onAct: (a: Action) => void;
  onAttach: (kind: "audience" | "asset") => void;
  note: ReactNode;
};

export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(function Composer({ value, onChange, onSend, busy, suggestions, onAct, onAttach, note }, ref) {
  const inner = useRef<HTMLTextAreaElement | null>(null);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const t = inner.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, 220)}px`;
  }, [value]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [menu]);

  const can = value.trim().length > 0 && !busy;
  return (
    <div className="cx-compose-wrap">
      <div className="cx-compose-in">
        <AnimatePresence initial={false}>
          {suggestions.length && !busy ? (
            <motion.div className="cx-sugs" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.2 }}>
              {suggestions.map((s) => (
                <button key={s.label} className="cx-sug" onClick={() => onAct(s.action)}>
                  {s.action.kind === "audience" ? <Users /> : s.action.kind === "launch" ? <Rocket /> : <Sparkles />}
                  {s.label}
                </button>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>
        <div className="cx-compose">
          <label className="cx-sr" htmlFor="cx-input">
            Message your growth agent
          </label>
          <textarea
            id="cx-input"
            ref={(el) => {
              inner.current = el;
              if (typeof ref === "function") ref(el);
              else if (ref) ref.current = el;
            }}
            rows={1}
            placeholder={busy ? "Your agent is working. Write your next message…" : "Tell your agent what you need…"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (can) onSend();
              }
            }}
          />
          <div className="cx-compose-bar">
            <div ref={menuRef} style={{ position: "relative" }}>
              <button className="cx-btn ghost icon" aria-label="Attach a file" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu((m) => !m)}>
                <Paperclip />
              </button>
              <AnimatePresence>
                {menu ? (
                  <motion.div className="cx-popover" role="menu" initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.98 }} transition={{ duration: 0.16, ease: EASE }}>
                    <button role="menuitem" className="cx-pop-item" onClick={() => (setMenu(false), onAttach("audience"))}>
                      <span className="cx-start-ic">
                        <Users />
                      </span>
                      <span>
                        <b>An audience</b>
                        <span>An Excel or CSV of people. You name it; nobody is contacted until you launch</span>
                      </span>
                    </button>
                    <button role="menuitem" className="cx-pop-item" onClick={() => (setMenu(false), onAttach("asset"))}>
                      <span className="cx-start-ic">
                        <FileUp />
                      </span>
                      <span>
                        <b>An asset</b>
                        <span>A deck, one-pager or case study. The agent scores it</span>
                      </span>
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            <span className="cx-compose-hint">
              <kbd>Enter</kbd> to send · <kbd>Shift</kbd> <kbd>Enter</kbd> new line
            </span>
            <button className="cx-send" onClick={onSend} disabled={!can} aria-label="Send">
              <ArrowUp />
            </button>
          </div>
        </div>
        <p className="cx-foot-note">{note}</p>
      </div>
    </div>
  );
});
