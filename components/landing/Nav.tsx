"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { DEMO_HREF, LOGIN_HREF } from "@/lib/site";
import { LANDING_LINKS } from "./links";
import { Mark } from "./Mark";

/** The landing page's own nav: transparent over the hero, a dark solid capsule once scrolled,
 *  tucked away while scrolling down and back on scroll up. Not the glass `Navbar`, which mounts
 *  the liquid-glass runtime the new page does not use. */
export function Nav() {
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = window.scrollY;
      setSolid(y > 24);
      setHidden(y > 640 && y > lastY + 2);
      if (Math.abs(y - lastY) > 2) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className={`lp-nav${solid || open ? " is-solid" : ""}${hidden && !open ? " is-hidden" : ""}`}>
        <Link href="/" className="lp-brand" aria-label="Flightpath home">
          <Mark />
          Flightpath
        </Link>
        <nav aria-label="Primary">
          <ul className="lp-navlinks">
            {LANDING_LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="lp-navend">
          <Link href={LOGIN_HREF} className="lp-signin">
            Sign in
          </Link>
          <Link href={DEMO_HREF} className="lp-navcta">
            Book a demo <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="lp-burger"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="lp-sheet"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>
      {open ? (
        <div id="lp-sheet" className="lp-sheet" data-lenis-prevent>
          {LANDING_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="big" onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <Link href={LOGIN_HREF} className="big" style={{ fontSize: 34, fontWeight: 600, padding: "8px 0" }}>
            Sign in
          </Link>
        </div>
      ) : null}
    </>
  );
}
