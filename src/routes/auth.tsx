import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

type Tab = "signin" | "signup";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { tab: string | undefined } => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in | Book Publishing Management System" },
      {
        name: "description",
        content: "Sign in or create an account for the Book Publishing Management System.",
      },
      { property: "og:title", content: "Sign in | Book Publishing Management System" },
      {
        property: "og:description",
        content: "Sign in or create an account for the Book Publishing Management System.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const [tab, setTab] = useState<Tab>(search.tab === "signup" ? "signup" : "signin");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  useEffect(() => {
    setAwaitingConfirmation(false);
    setResetSent(false);
  }, [tab]);

  async function handleSignIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Signed in");
    window.location.assign("/dashboard");
  }

  async function handleSignUp(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: window.location.origin,
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      toast.success("Account created");
      window.location.assign("/dashboard");
      return;
    }
    setAwaitingConfirmation(true);
  }

  async function handleReset(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setResetSent(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 py-5">
          <span className="grid size-9 place-items-center rounded-sm bg-primary font-display text-lg font-semibold text-primary-foreground">
            B
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            Book Publishing Management
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <div className="mb-8 grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary p-1">
          <button
            type="button"
            onClick={() => setTab("signin")}
            className={`rounded-sm px-3 py-2 text-sm font-medium transition-colors ${
              tab === "signin"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setTab("signup")}
            className={`rounded-sm px-3 py-2 text-sm font-medium transition-colors ${
              tab === "signup"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Create account
          </button>
        </div>

        {awaitingConfirmation ? (
          <div className="rounded-md border border-border bg-card p-6">
            <h2 className="font-display text-xl font-semibold">Confirm your email</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              We sent a confirmation link to <strong>{email.trim()}</strong>. Open it, then sign in.
            </p>
            <button
              type="button"
              onClick={() => setAwaitingConfirmation(false)}
              className="mt-6 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Back to sign in
            </button>
          </div>
        ) : tab === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <Field label="Email address" type="email" value={email} onChange={setEmail} required />
            <Field
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowReset((v) => !v);
                setResetSent(false);
              }}
              className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Forgot your password?
            </button>

            {showReset && (
              <div className="rounded-md border border-border bg-secondary/60 p-4">
                {resetSent ? (
                  <p className="text-sm text-muted-foreground">
                    If that address has an account, a reset link is on its way. Check your inbox and
                    follow the link to choose a new password.
                  </p>
                ) : (
                  <form onSubmit={handleReset} className="space-y-3">
                    <Field
                      label="Send reset link to"
                      type="email"
                      value={resetEmail}
                      onChange={setResetEmail}
                      required
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-60"
                    >
                      {busy ? "Sending…" : "Send reset link"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-4">
            <Field label="Full name" value={fullName} onChange={setFullName} required />
            <Field label="Email address" type="email" value={email} onChange={setEmail} required />
            <Field
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              required
              hint="At least 6 characters."
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Creating account…" : "Create account"}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              New accounts start with the Author role. An admin can change it later.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
      />
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
