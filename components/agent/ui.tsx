"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, TriangleAlert, Upload, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Flightpath's climbing path, drawn in currentColor so it sits on any tile. */
export function PathGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 17c4 0 5-10.5 9.5-10.5 2.6 0 3 3.5 7.5 3.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="19.5" cy="10" r="2.4" fill="currentColor" />
    </svg>
  );
}

export function Brand({ tag }: { tag?: string }) {
  return (
    <div className="cx-brand">
      <span className="cx-mark">
        <PathGlyph />
      </span>
      Flightpath
      {tag ? <span className="cx-tag">{tag}</span> : null}
    </div>
  );
}

export function LinkedInGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.5 4.78 5.75v5.7h-4v-5.05c0-1.2-.02-2.75-1.75-2.75-1.75 0-2.02 1.3-2.02 2.65v5.15h-4v-11Z" />
    </svg>
  );
}

export const initials = (s: string | null | undefined) =>
  (s ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function ago(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const d = t - now;
  const a = Math.abs(d);
  const fmt = (n: number, u: string) => (d < 0 ? `${n}${u} ago` : `in ${n}${u}`);
  if (a < 60_000) return d < 0 ? "just now" : "now";
  if (a < 3_600_000) return fmt(Math.round(a / 60_000), "m");
  if (a < 86_400_000) return fmt(Math.round(a / 3_600_000), "h");
  if (a < 7 * 86_400_000) return fmt(Math.round(a / 86_400_000), "d");
  return new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export const human = (k: string) => {
  const s = k.replace(/_/g, " ").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
};

/**
 * Renders the agent's free-form jsonb (firmographics, funnel, channels…) without assuming a shape:
 * strings as text, string arrays as a list (or chips when `chips`), objects as labelled rows.
 */
export function Json({ value, chips = false, depth = 0 }: { value: unknown; chips?: boolean; depth?: number }): ReactNode {
  if (value == null || value === "") return <span className="cx-muted">—</span>;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return <span>{String(value)}</span>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="cx-muted">—</span>;
    const flat = value.every((v) => typeof v !== "object" || v === null);
    if (flat && chips)
      return (
        <div className="cx-chips">
          {value.map((v, i) => (
            <span className="cx-chip" key={i}>
              {String(v)}
            </span>
          ))}
        </div>
      );
    return (
      <ul className="cx-list">
        {value.map((v, i) => (
          <li key={i}>{flat ? String(v) : <Json value={v} depth={depth + 1} />}</li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v != null && v !== "");
    if (!entries.length) return <span className="cx-muted">—</span>;
    if (depth > 2) return <span>{entries.map(([k, v]) => `${human(k)}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join("; ")}</span>;
    return (
      <dl className="cx-kv">
        {entries.map(([k, v]) => (
          <div className="cx-kv-row" key={k}>
            <dt>{human(k)}</dt>
            <dd>
              <Json value={v} chips={chips} depth={depth + 1} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return null;
}

/* ------------------------------------------------------------------ modal */

export function Modal({ open, onClose, title, sub, children, width }: { open: boolean; onClose: () => void; title: string; sub?: ReactNode; children: ReactNode; width?: number }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>("input, textarea, select, button[data-autofocus]")?.focus(), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>("button, input, textarea, select, a[href]")].filter((x) => !x.hasAttribute("disabled"));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="cx-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div
            ref={ref}
            className="cx-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            style={width ? { maxWidth: width } : undefined}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="cx-modal-h">
              <div>
                <h2 id={id}>{title}</h2>
                {sub ? <p>{sub}</p> : null}
              </div>
              <button className="cx-btn ghost icon sm" onClick={onClose} aria-label="Close">
                <X />
              </button>
            </div>
            <div className="cx-modal-b">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ drop zone */

export function DropZone({ accept, file, onFile, title, hint }: { accept?: string; file: File | null; onFile: (f: File | null) => void; title: string; hint: string }) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={`cx-drop${over ? " over" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
    >
      <Upload />
      <b>{file ? file.name : title}</b>
      <span>{file ? `${(file.size / 1024).toFixed(file.size < 102400 ? 1 : 0)} KB · click to change` : hint}</span>
      <input type="file" accept={accept} onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </label>
  );
}

/* ------------------------------------------------------------------ toasts */

export type Toast = { id: number; text: string; tone: "ok" | "bad" };

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "bad" ? 6000 : 3600);
  }, []);
  return { toasts, push };
}

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="cx-toasts" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} className={`cx-toast${t.tone === "bad" ? " bad" : ""}`} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.22, ease: EASE }} layout>
            {t.tone === "bad" ? <TriangleAlert /> : <Check />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="cx-empty">
      <span className="cx-empty-ic">{icon}</span>
      <b>{title}</b>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}
