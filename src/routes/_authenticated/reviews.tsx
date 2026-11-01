import { createFileRoute } from "@tanstack/react-router";

import { DataTable } from "@/components/data-table";
import { Notice, PageHeader, StatusPill } from "@/components/page-parts";
import { formatDate } from "@/lib/format";
import { listReviews } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/reviews")({
  loader: () => listReviews(),
  component: ReviewsPage,
});

function ReviewsPage() {
  const reviews = Route.useLoaderData();

  return (
    <>
      <PageHeader
        eyebrow="Module 3"
        title="Editing and review"
        description="Every review record, who is assigned to it, and what has been written back."
      />

      <div className="space-y-4">
        <Notice>
          Review records are created by the editing team. This page shows the records that exist
          today; adding and responding to reviews comes with the next stage of the build.
        </Notice>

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
                  <span className="line-clamp-3 max-w-md text-muted-foreground">
                    {row.comments}
                  </span>
                ) : (
                  "—"
                ),
            },
            { header: "Reviewed", cell: (row) => formatDate(row.reviewed_at) },
          ]}
        />
      </div>
    </>
  );
}
