import { useQueryClient } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import {
  BookOpen,
  FileSignature,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  TrendingUp,
  Users,
} from "lucide-react";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { displayName, useAccess } from "@/lib/access";
import { roleLabel, visibleModules, type ModuleKey } from "@/lib/roles";

const MODULE_ICONS: Record<ModuleKey, typeof Users> = {
  users: Users,
  manuscripts: FileText,
  reviews: MessageSquare,
  contracts: FileSignature,
  production: Package,
  catalog: BookOpen,
  reports: TrendingUp,
};

function navClass(isActive: boolean) {
  return [
    "flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm whitespace-nowrap transition-colors",
    isActive
      ? "bg-primary/10 font-medium text-primary"
      : "text-muted-foreground hover:bg-accent hover:text-foreground",
  ].join(" ");
}

export function AppShell() {
  const access = useAccess();
  const router = useRouter();
  const queryClient = useQueryClient();
  const modules = visibleModules(access.roles);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const linkClass = (path: string) => navClass(pathname === path);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    router.navigate({ to: "/auth", search: { tab: "signin" }, replace: true });
  }

  const brand = (
    <div className="flex items-center gap-2.5 px-5 py-5">
      <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-primary font-display text-base font-semibold text-primary-foreground">
        B
      </span>
      <span className="font-display text-[15px] leading-tight font-semibold tracking-tight">
        Book Publishing
        <br />
        Management
      </span>
    </div>
  );

  const navLinks = (
    <>
      <Link to="/dashboard" className={linkClass("/dashboard")}>
        <LayoutDashboard className="size-4 shrink-0" />
        Dashboard
      </Link>
      {modules.map((module) => {
        const Icon = MODULE_ICONS[module.key];
        return (
          <Link
            key={module.key}
            to={module.path}
            className={linkClass(module.path)}
            title={module.title}
          >
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{module.shortTitle}</span>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[17rem_1fr]">
      <aside className="hidden border-r border-border bg-sidebar md:flex md:flex-col">
        {brand}
        <nav className="flex-1 space-y-1 px-3 pb-6">{navLinks}</nav>
        <div className="border-t border-border px-5 py-4">
          <p className="truncate text-sm font-medium text-foreground">{displayName(access)}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{access.email}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {access.roles.length === 0 ? (
              <Badge variant="outline" className="text-[11px]">
                No role yet
              </Badge>
            ) : (
              access.roles.map((role) => (
                <Badge key={role} variant="outline" className="text-[11px]">
                  {roleLabel(role)}
                </Badge>
              ))
            )}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Link
              to="/profile"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              My account
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              className="ml-auto h-7 px-2 text-xs text-muted-foreground"
            >
              <LogOut className="size-3.5" />
              Sign out
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 md:hidden">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-sm bg-primary font-display text-sm font-semibold text-primary-foreground">
              B
            </span>
            <span className="font-display text-sm font-semibold">Book Publishing</span>
          </div>
          <Button variant="ghost" size="sm" onClick={signOut} className="h-7 px-2 text-xs">
            <LogOut className="size-3.5" />
            Sign out
          </Button>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2 md:hidden">
          <Link to="/dashboard" className={linkClass("/dashboard")}>
            Dashboard
          </Link>
          {modules.map((module) => (
            <Link key={module.key} to={module.path} className={linkClass(module.path)}>
              {module.shortTitle}
            </Link>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8">
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading this page…</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
