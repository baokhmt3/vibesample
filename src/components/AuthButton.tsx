"use client";

import { useAuth } from "@/components/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabaseBrowser";
import { LogIn, LogOut, Mail, User } from "lucide-react";
import { useMemo, useState } from "react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function AuthButton() {
  const { user, isReady } = useAuth();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    setBusy(true);
    try {
      if (!supabase) return;
      await supabase.auth.signOut();
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (!supabase) {
        throw new Error("Supabase is not configured (missing env vars).");
      }
      if (mode === "signUp") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setOpen(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setOpen(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Auth failed");
    } finally {
      setBusy(false);
    }
  }

  if (!isReady) {
    return (
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-2 text-sm font-semibold text-foreground/70 backdrop-blur"
        disabled
      >
        <User className="h-4 w-4" />
        Loading…
      </button>
    );
  }

  if (user) {
    return (
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-2 text-sm font-semibold text-foreground/80 backdrop-blur transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-60"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    );
  }

  if (!supabase) {
    return (
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-2 text-sm font-semibold text-foreground/70 backdrop-blur"
        title="Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
      >
        <User className="h-4 w-4" />
        Supabase not set
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-2 text-sm font-semibold text-foreground/85 backdrop-blur transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <LogIn className="h-4 w-4" />
        Sign in
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface/80 p-6 shadow-[var(--shadow)] backdrop-blur">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
                  SUPABASE AUTH
                </p>
                <h2 className="mt-2 font-[var(--font-display)] text-2xl font-semibold tracking-tight">
                  {mode === "signUp" ? "Create an account" : "Welcome back"}
                </h2>
                <p className="mt-2 text-sm text-foreground/60">
                  Sign in to save looks to your private library.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-border bg-background/40 px-3 py-1 text-xs font-semibold text-foreground/70 transition hover:bg-background/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                Close
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <label className="block">
                <span className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
                  EMAIL
                </span>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-border bg-background/40 px-3 py-2">
                  <Mail className="h-4 w-4 text-foreground/55" />
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="you@studio.com"
                    className="w-full bg-transparent text-sm text-foreground/90 outline-none placeholder:text-foreground/35"
                    autoComplete="email"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-semibold tracking-[0.18em] text-foreground/55">
                  PASSWORD
                </span>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  placeholder="••••••••"
                  className="mt-2 w-full rounded-2xl border border-border bg-background/40 px-3 py-2 text-sm text-foreground/90 outline-none placeholder:text-foreground/35 focus:ring-2 focus:ring-accent/40"
                  autoComplete={mode === "signUp" ? "new-password" : "current-password"}
                />
              </label>

              {error ? (
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              ) : null}

              <button
                type="button"
                disabled={busy || !email || !password}
                onClick={() => void submit()}
                className={cn(
                  "mt-2 inline-flex w-full items-center justify-center rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-60",
                  busy ? "opacity-60" : "hover:opacity-90",
                )}
              >
                {busy ? "Please wait…" : mode === "signUp" ? "Sign up" : "Sign in"}
              </button>

              <button
                type="button"
                onClick={() => setMode((m) => (m === "signIn" ? "signUp" : "signIn"))}
                className="w-full rounded-full border border-border bg-surface/60 px-5 py-3 text-sm font-semibold text-foreground/85 transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                {mode === "signIn" ? "Create an account" : "I already have an account"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

