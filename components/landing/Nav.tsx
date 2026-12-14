"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DEMO_HREF } from "@/lib/site";
import { Mark } from "./Mark";

/** Logo and one action. Transparent at the top, a blurred bar once the page scrolls. */
export function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`lp-nav${scrolled ? " scrolled" : ""}`}>
      <div className="lp-nav-in">
        <Link href="/" className="lp-logo" aria-label="Flightpath home">
          <Mark size={28} /> Flightpath
        </Link>
        <Link href={DEMO_HREF} className="lp-nav-cta">
          Book a demo
        </Link>
      </div>
    </header>
  );
}
