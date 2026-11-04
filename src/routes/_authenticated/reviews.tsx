import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from '@tanstack/react-start';

import { DataTable } from "@/components/data-table";
import { PageHeader, StatusPill } from "@/components/page-parts";
import { PublishingForm } from '@/components/publishing-form';
import { useAccess } from '@/lib/access';
import { canDecideReview, type ReviewDecision } from '@/lib/publishing';
import { assignReview, decideReview, getReviewOptions } from '@/functions/publishing.functions';
import { formatDate } from "@/lib/format";
import { listReviews, listManuscripts } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/reviews")({
  head: () => ({ meta: [{ title: 'Editing and Review | Book Publishing Hub' }, { name: 'description', content: 'Manuscript assignments, decisions and review history.' }, { property: 'og:title', content: 'Editing and Review | Book Publishing Hub' }, { property: 'og:description', content: 'Manuscript assignments, decisions and review history.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  loader: async () => {
    const [reviews, manuscripts, editors] = await Promise.all([listReviews(), listManuscripts(), getReviewOptions()]);
    return { reviews, manuscripts, editors };
  },
  component: ReviewsPage,
});

function ReviewsPage() {
  const { reviews, manuscripts, editors } = Route.useLoaderData();
  const access = useAccess();
  const assign = useServerFn(assignReview);
  const decide = useServerFn(decideReview);

  return (
    <>
      <PageHeader
        eyebrow="Module 3"
        title="Editing and review"
      >
        {access.roles.includes('admin') && <PublishingForm title="Assign manuscript" action="Assign manuscript" fields={[
          { name: 'manuscript', label: 'Manuscript', options: manuscripts.filter(m => !reviews.some(r => r.manuscript_id === m.id && ['pending','in_progress'].includes(r.status))).map(m => ({ value: m.id, label: m.title })) },
          { name: 'editor', label: 'Editor', options: editors.map(e => ({ value: e.id, label: e.full_name || e.email || 'Unnamed Editor' })) },
        ]} submit={v => assign({ data: { manuscriptId: (v['manuscript'] ?? ''), editorId: (v['editor'] ?? '') } })} />}
      </PageHeader>

      <div className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Review history</h2>

        <DataTable
          rows={reviews}
          rowKey={(row) => row.id}
          emptyMessage="No review records yet."
          columns={[
            { header: "Manuscript", cell: (row) => row.manuscriptTitle },
            { header: "Reviewer", cell: (row) => row.reviewerName },
            { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
            {
              header: "Comments",
              cell: (row) =>
                row.comments ? (
                  <span className="block max-w-md whitespace-pre-wrap break-words text-muted-foreground">
                    {row.comments}
                  </span>
                ) : (
                  "—"
                ),
            },
            { header: "Reviewed", cell: (row) => formatDate(row.reviewed_at) },
            { header: 'Decision', cell: row => canDecideReview(access.roles, access.userId, row.reviewer_id) && ['pending','in_progress'].includes(row.status) ?
              <PublishingForm title="Save review decision" action="Review" fields={[
                { name: 'decision', label: 'Decision', options: [{ value: 'approved', label: 'Accept' }, { value: 'declined', label: 'Reject' }, { value: 'revision_requested', label: 'Request Revision' }] },
                { name: 'comments', label: 'Review comments', type: 'textarea' },
              ]} submit={v => decide({ data: { reviewId: row.id, decision: (v['decision'] ?? '') as ReviewDecision, comments: (v['comments'] ?? '') } })} /> : '—' },
          ]}
        />
      </div>
    </>
  );
}
