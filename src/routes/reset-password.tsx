import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password | Book Publishing Management System" },
      {
        name: "description",
        content: "Set a new password for your Book Publishing Management System account.",
      },
      { property: "og:title", content: "Choose a new password" },
      {
        property: "og:description",
        content: "Set a new password for your Book Publishing Management System account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    // The reset link lands here with type=recovery in the URL fragment; only then
    // is there a recovery session allowed to change the password.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hash.get("type") !== "recovery") {
      toast.error("Open this page from the reset link in your email.");
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setReady(true);
      } else {
        toast.error("That reset link has expired. Request a new one.");
      }
    });
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      toast.error("The two passwords don't match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated. You can sign in now.");
    await supabase.auth.signOut();
    router.navigate({ to: "/auth", search: { tab: "signin" }, replace: true });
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
        <h1 className="font-display text-2xl font-semibold">Choose a new password</h1>
        {ready ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">New password</span>
              <input
                type="password"
                value={password}
                required
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Confirm new password</span>
              <input
                type="password"
                value={confirm}
                required
                onChange={(event) => setConfirm(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save new password"}
            </button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Waiting for a valid reset link. Request a new one from the sign-in page if this doesn't
            resolve.
          </p>
        )}
      </main>
    </div>
  );
}
