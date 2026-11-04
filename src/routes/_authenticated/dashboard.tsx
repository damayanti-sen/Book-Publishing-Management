import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { pageHead } from '@/lib/page-head';
import { useState } from "react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { Notice, PageHeader, StatCard, StatusPill } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { useAccess } from "@/lib/access";
import { formatDate } from "@/lib/format";
import { canReview, canSeeContracts } from "@/lib/roles";
import { getDashboard, markMyNotificationsRead } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead('Dashboard', 'Your publishing dashboard and in-app notifications.'),
  loader: () => getDashboard(),
  component: DashboardPage,
});

function DashboardPage() {
  const data = Route.useLoaderData();
  const access = useAccess();
  const router = useRouter();
  const [marking, setMarking] = useState(false);

  async function markAllRead() {
    setMarking(true);
    try {
      await markMyNotificationsRead();
      await router.invalidate();
      toast.success("Notifications marked as read.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update notifications.");
    } finally {
      setMarking(false);
    }
  }

  const firstName = displayName(access).split(" ")[0];
  const stats = [
    { label: "Books", value: data.counts.books, hint: "Titles in the catalog" },
    { label: "Manuscripts", value: data.counts.manuscripts, hint: "Visible to you" },
    ...(canReview(access.roles)
      ? [
          {
            label: "Awaiting review",
            value: data.counts.pendingReviews,
            hint: "Review records not started",
          },
        ]
      : []),
    ...(canSeeContracts(access.roles)
      ? [
          {
            label: "Active contracts",
            value: data.counts.activeContracts,
            hint: "Currently in force",
          },
          {
            label: "Royalties due",
            value: data.counts.pendingRoyalties,
            hint: "Not yet paid",
          },
        ]
      : []),
    {
      label: "Unread notices",
      value: data.counts.unreadNotifications,
      hint: "Messages for you",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description="A snapshot of what is happening across the publishing house right now."
      >
        <Button asChild variant="outline" size="sm">
          <Link to="/manuscripts">Go to manuscripts</Link>
        </Button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={String(stat.value)} hint={stat.hint} />
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Recent manuscripts</h2>
          <DataTable
            rows={data.recentManuscripts}
            rowKey={(row) => row.id}
            emptyMessage="No manuscripts have been submitted yet."
            columns={[
              { header: "Manuscript", cell: (row) => <span className="font-medium">{row.title}</span> },
              ...(canReview(access.roles)
                ? [{ header: "Author", cell: (row: (typeof data.recentManuscripts)[number]) => row.author }]
                : []),
              { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
              { header: "Received", cell: (row) => formatDate(row.submittedAt) },
            ]}
          />
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">Notices</h2>
            {data.counts.unreadNotifications > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllRead}
                disabled={marking}
                className="h-7 text-xs text-muted-foreground"
              >
                {marking ? "Marking…" : "Mark all read"}
              </Button>
            )}
          </div>
          {data.notifications.length === 0 ? (
            <Notice>Nothing new for you right now.</Notice>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border bg-card">
              {data.notifications.map((notice) => (
                <li key={notice.id} className="px-4 py-3">
                  <div className="flex items-start gap-2">
                    {!notice.is_read && (
                      <span
                        aria-label="Unread"
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{notice.title}</p>
                      {notice.message && (
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {notice.message}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(notice.created_at)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function displayName(access: { fullName: string; email: string }) {
  return access.fullName.trim() || access.email;
}
