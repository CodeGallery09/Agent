"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { agentApi } from "@/lib/agent/client";
import { DEMO_HREF } from "@/lib/site";
import { Brand, EASE } from "./ui";

/** Strands from three sources converging on one point: the landing page's brief, drawn quietly. */
function Strands() {
  const ys = [40, 110, 180, 250, 320, 390, 460];
  return (
    <svg className="cx-auth-lines" viewBox="0 0 700 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ys.map((y, i) => (
        <motion.path
          key={y}
          d={`M-20 ${y} C 280 ${y}, 360 250, 580 250 L 760 250`}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.12 + (i % 3) * 0.05}
          strokeWidth={1}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.6, delay: 0.15 + i * 0.07, ease: EASE }}
        />
      ))}
      <motion.circle cx="580" cy="250" r="5" fill="#fff" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.4, duration: 0.4 }} />
      <motion.circle cx="580" cy="250" r="18" fill="none" stroke="#fff" strokeOpacity={0.25} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [0.6, 1.4], opacity: [0.6, 0] }} transition={{ delay: 1.6, duration: 2.2, repeat: Infinity, ease: "easeOut" }} />
    </svg>
  );
}

export function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    setError(null);
    try {
      await agentApi.signIn(email, password);
      window.location.assign("/agent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign in.");
      setBusy(false);
    }
  }

  return (
    <main className="cx cx-auth" id="main">
      <section className="cx-auth-art">
        <Strands />
        <Link href="/" aria-label="Flightpath home">
          <Brand />
        </Link>
        <motion.div className="cx-auth-quote" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}>
          <h1>
            You set the strategy.
            <br />
            <span className="cx-serif">It runs the growth.</span>
          </h1>
          <p>Your growth agent researches the company, defines the audience, writes the strategy and runs outreach. You steer it in plain words.</p>
        </motion.div>
        <div className="cx-auth-foot">Flightpath · Agent console</div>
      </section>

      <section className="cx-auth-form">
        <motion.div className="cx-auth-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.2 }}>
          <div>
            <h2>Sign in</h2>
            <p>Welcome back. Pick up where your agent left off.</p>
          </div>
          <form onSubmit={submit} noValidate>
            <label className="cx-field">
              <span>Email</span>
              <input className="cx-input" type="email" autoComplete="username" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </label>
            <label className="cx-field">
              <span>Password</span>
              <div className="cx-pw">
                <input className="cx-input" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error ? (
              <motion.p className="cx-err" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                {error}
              </motion.p>
            ) : null}
            <button className="cx-btn primary block" type="submit" disabled={busy}>
              {busy ? <LoaderCircle className="cx-spin" /> : null}
              {busy ? "Signing in" : "Continue"}
              {busy ? null : <ArrowRight />}
            </button>
          </form>
          <p className="cx-auth-alt">
            No account yet? <Link href={DEMO_HREF}>Book a demo</Link> · <Link href="/">Back to the site</Link>
          </p>
        </motion.div>
      </section>
    </main>
  );
}
