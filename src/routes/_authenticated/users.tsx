import { createFileRoute, useRouter } from "@tanstack/react-router";
import { pageHead } from '@/lib/page-head';
import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { Notice, PageHeader } from "@/components/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/format";
import { APP_ROLES, roleLabel, type AppRole } from "@/lib/roles";
import { assignRole, listAccounts, removeRole } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => pageHead('Users and Accounts', 'Publishing team accounts and protected roles.'),
  loader: () => listAccounts(),
  component: UsersPage,
});

function UsersPage() {
  const accounts = Route.useLoaderData();

  return (
    <>
      <PageHeader
        eyebrow="Module 1"
        title="Users and accounts"
        description="Everyone with an account, and the roles that decide what they can open."
      />

      <div className="space-y-4">
        <Notice>
          New accounts join as an Author. Here an admin can add another role or remove one. At least
          one admin is always kept.
        </Notice>

        <DataTable
          rows={accounts}
          rowKey={(row) => row.id}
          emptyMessage="No accounts yet."
          columns={[
            {
              header: "Name",
              cell: (row) => row.full_name?.trim() || <span className="italic">Not filled in</span>,
            },
            { header: "Email", cell: (row) => row.email ?? "—" },
            { header: "Phone", cell: (row) => row.phone ?? "—" },
            { header: "Joined", cell: (row) => formatDate(row.created_at) },
            {
              header: "Roles",
              cell: (row) => (
                <div className="flex flex-wrap gap-1.5">
                  {row.roles.length === 0 ? (
                    <span className="text-sm text-muted-foreground">None</span>
                  ) : (
                    row.roles.map((role) => (
                      <Badge key={role} variant="outline" className="gap-1 pr-1">
                        {roleLabel(role)}
                        <RoleRemover userId={row.id} role={role} />
                      </Badge>
                    ))
                  )}
                </div>
              ),
            },
            {
              header: "Add role",
              cell: (row) => <RoleAdder userId={row.id} existing={row.roles} />,
            },
          ]}
        />
      </div>
    </>
  );
}

function RoleRemover({ userId, role }: { userId: string; role: AppRole }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await removeRole({ data: { userId, role } });
      await router.invalidate();
      toast.success(`${roleLabel(role)} removed.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the role.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
      aria-label={`Remove ${roleLabel(role)} role`}
      className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
    >
      <X className="size-3" />
    </button>
  );
}

function RoleAdder({ userId, existing }: { userId: string; existing: AppRole[] }) {
  const router = useRouter();
  const options = APP_ROLES.filter((value) => !existing.includes(value));
  const [role, setRole] = useState<AppRole>(options[0] ?? "author");
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    try {
      await assignRole({ data: { userId, role } });
      await router.invalidate();
      toast.success(`${roleLabel(role)} added.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add the role.");
    } finally {
      setBusy(false);
    }
  }

  if (options.length === 0) {
    return <span className="text-sm text-muted-foreground">All roles held</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={role} onValueChange={(value) => setRole(value as AppRole)}>
        <SelectTrigger className="h-8 w-[9rem]" aria-label="Role to add">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((value) => (
            <SelectItem key={value} value={value}>
              {roleLabel(value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="outline" size="sm" onClick={add} disabled={busy}>
        {busy ? "Adding…" : "Add"}
      </Button>
    </div>
  );
}
