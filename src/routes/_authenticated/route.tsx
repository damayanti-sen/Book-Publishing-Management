import { createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { AccessProvider } from "@/lib/access";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccess } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth", search: { tab: "signin" } });
    }
  },
  loader: () => getMyAccess(),
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const access = Route.useLoaderData();

  return (
    <AccessProvider value={access}>
      <AppShell />
    </AccessProvider>
  );
}
