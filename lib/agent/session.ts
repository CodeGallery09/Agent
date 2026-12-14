import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Sign-in for the agent console (`/agent`). **Hardcoded on purpose**, at the user's request: one
 * email and one password, no database. The session is an httpOnly cookie holding the email and an
 * HMAC of it, so it cannot be forged without the secret. `AUTH_SESSION_SECRET` signs it when set;
 * otherwise a fixed fallback does (fine for a demo, change it for anything real).
 *
 * This is separate from the workspace sign-in in `lib/auth.ts` (`/login` → `/dashboard`).
 */
export const CONSOLE_EMAIL = "admin@flightpath.ai";
export const CONSOLE_PASSWORD = "Flightpath@2026";

export const CONSOLE_COOKIE = "fp_console";
const MAX_AGE = 60 * 60 * 24 * 14;
const secret = () => process.env.AUTH_SESSION_SECRET || "flightpath-console-demo-secret";
const sign = (v: string) => createHmac("sha256", secret()).update(`console:${v}`).digest("hex");

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function checkCredentials(email: string, password: string): boolean {
  return same(email.trim().toLowerCase(), CONSOLE_EMAIL) && same(password, CONSOLE_PASSWORD);
}

export function sessionValue(): string {
  return `${CONSOLE_EMAIL}.${sign(CONSOLE_EMAIL)}`;
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};

/** The signed-in email, or null. Reads the request's cookies (server components and route handlers). */
export async function consoleUser(): Promise<string | null> {
  const v = (await cookies()).get(CONSOLE_COOKIE)?.value;
  if (!v) return null;
  const i = v.lastIndexOf(".");
  if (i < 1) return null;
  const email = v.slice(0, i);
  return email === CONSOLE_EMAIL && same(v.slice(i + 1), sign(email)) ? email : null;
}
