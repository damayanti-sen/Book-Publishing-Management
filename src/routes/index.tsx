import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Book Publishing Management System" },
      {
        name: "description",
        content:
          "Sign in to manage manuscripts, editing, contracts, royalties, production and book inventory.",
      },
      { property: "og:title", content: "Book Publishing Management System" },
      {
        property: "og:description",
        content:
          "A single workspace for manuscripts, editing, contracts, royalties, production and book inventory.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        router.navigate({ to: "/dashboard", replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-sm bg-primary font-display text-lg font-semibold text-primary-foreground">
              B
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              Book Publishing Management
            </span>
          </div>
          <a
            href="/auth"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Publishing workspace
        </p>
        <h1 className="mt-4 max-w-2xl font-display text-5xl leading-[1.05] font-semibold tracking-tight text-foreground">
          Every book, from manuscript to royalty statement.
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
          One place for submissions, editing, contracts, royalties, production, distribution and
          inventory. Sign in to see the modules available to your role.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="/auth"
            className="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Sign in
          </a>
          <a
            href="/auth?tab=signup"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Create an account
          </a>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto w-full max-w-5xl px-6 py-6 text-sm text-muted-foreground">
          Book Publishing Management System
        </div>
      </footer>
    </div>
  );
}
