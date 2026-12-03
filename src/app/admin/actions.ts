"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/admin/password";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken, verifySessionToken } from "@/lib/admin/session";
import { clearFailures, recordFailure, tooManyAttempts } from "@/lib/admin/rate-limit";

export interface LoginState {
  error?: string;
}

/** Every server action calls this first: the middleware is not the only fence. */
export async function requireAdmin(): Promise<void> {
  const store = await cookies();
  const ok = await verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!ok) redirect("/admin/login");
}

async function clientIp(): Promise<string> {
  const head = await headers();
  return (
    head.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    head.get("x-real-ip") ??
    "unknown"
  );
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const ip = await clientIp();
  if (tooManyAttempts(ip)) {
    return { error: "Too many attempts. Try again in 15 minutes." };
  }

  const password = String(formData.get("password") ?? "");
  const stored = process.env.ADMIN_PASSWORD_HASH;
  if (!stored) {
    return { error: "ADMIN_PASSWORD_HASH is not set on the server." };
  }

  if (!password || !verifyPassword(password, stored)) {
    recordFailure(ip);
    return { error: "Wrong password." };
  }

  clearFailures(ip);
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  const next = String(formData.get("next") ?? "/admin");
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/admin/login");
}
